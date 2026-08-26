export interface Snapshot {
  cpu: number
  ram: number
  ramUsed: number
  ramTotal: number
  down: number
  up: number
  fps: number
}

const RAM_TOTAL = 16

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

class Telemetry {
  private snapshot: Snapshot = {
    cpu: 22,
    ram: 58,
    ramUsed: 9.3,
    ramTotal: RAM_TOTAL,
    down: 42_000,
    up: 8_000,
    fps: 60,
  }

  private cpuTarget = 24
  private ramTarget = 58
  private netBurst = 1
  private boost = 0
  private history = { cpu: [] as number[], down: [] as number[], ram: [] as number[] }
  private listeners = new Set<() => void>()
  private timer: ReturnType<typeof setInterval> | null = null
  private frames = 0
  private fpsWindowStart = 0
  private rafId = 0
  private started = false

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn)
    this.ensureStarted()
    return () => {
      this.listeners.delete(fn)
      if (this.listeners.size === 0) this.stop()
    }
  }

  getSnapshot = (): Snapshot => this.snapshot

  /** inject user energy (scroll velocity / mouse speed): 0..1 */
  pulse = (amount: number): void => {
    this.boost = clamp(this.boost + amount, 0, 1)
  }

  getHistory(kind: 'cpu' | 'down' | 'ram'): number[] {
    return this.history[kind]
  }

  private ensureStarted(): void {
    if (this.started) return
    this.started = true
    this.fpsWindowStart = performance.now()
    const loop = (): void => {
      this.frames++
      const now = performance.now()
      if (now - this.fpsWindowStart >= 1000) {
        this.snapshot = { ...this.snapshot, fps: Math.round((this.frames * 1000) / (now - this.fpsWindowStart)) }
        this.frames = 0
        this.fpsWindowStart = now
      }
      this.rafId = requestAnimationFrame(loop)
    }
    this.rafId = requestAnimationFrame(loop)
    this.timer = setInterval(() => this.tick(), 500)
  }

  private stop(): void {
    if (this.timer) clearInterval(this.timer)
    cancelAnimationFrame(this.rafId)
    this.started = false
  }

  private tick(): void {
    const s = this.snapshot
    this.boost *= 0.72

    if (Math.random() < 0.14) this.cpuTarget = 10 + Math.random() * 80
    if (Math.random() < 0.05) this.cpuTarget = 85 + Math.random() * 12
    this.cpuTarget += this.boost * 30
    const cpu = clamp(s.cpu + (this.cpuTarget - s.cpu) * 0.35 + (Math.random() - 0.5) * 6, 4, 98)

    this.ramTarget += (Math.random() - 0.5) * 2.2 + this.boost * 1.5
    this.ramTarget = clamp(this.ramTarget, 38, 90)
    const ram = clamp(s.ram + (this.ramTarget - s.ram) * 0.12, 30, 96)

    if (Math.random() < 0.09) this.netBurst = 6 + Math.random() * 34
    this.netBurst *= 0.82
    const burstBoost = 1 + this.boost * 26
    const down = clamp((18_000 + Math.random() * 30_000) * this.netBurst * burstBoost, 900, 9_400_000)
    const up = clamp(down * (0.08 + Math.random() * 0.3), 300, 1_200_000)

    this.history.cpu = [...this.history.cpu.slice(-47), cpu]
    this.history.down = [...this.history.down.slice(-47), down]
    this.history.ram = [...this.history.ram.slice(-47), ram]

    this.snapshot = { ...s, cpu, ram, ramUsed: (ram / 100) * RAM_TOTAL, down, up }
    this.listeners.forEach((fn) => fn())
  }
}

export const telemetry = new Telemetry()

export function formatSpeed(bytesPerSecond: number): string {
  if (bytesPerSecond >= 1024 ** 3) return (bytesPerSecond / 1024 ** 3).toFixed(2) + ' GB/s'
  if (bytesPerSecond >= 1024 ** 2) return (bytesPerSecond / 1024 ** 2).toFixed(1) + ' MB/s'
  if (bytesPerSecond >= 1024) return (bytesPerSecond / 1024).toFixed(0) + ' KB/s'
  return Math.round(bytesPerSecond) + ' B/s'
}

const FAKE_PROCS_CPU = ['kernel_task', 'WindowServer', 'Chrome Helper', 'node', 'Code Helper', 'mds_stores']
const FAKE_PROCS_RAM = ['Chrome Helper', 'Code Helper', 'Slack Helper', 'node', 'Firefox', 'Xcode']

export interface ProcInfo {
  name: string
  value: number
}

export function fakeTopProcs(): { cpu: ProcInfo[]; ram: ProcInfo[] } {
  const jitter = (base: number) => base * (0.7 + Math.random() * 0.6)
  const pick = (pool: string[]) => [...pool].sort(() => Math.random() - 0.5).slice(0, 3)
  return {
    cpu: pick(FAKE_PROCS_CPU).map((name) => ({ name, value: jitter(18) })),
    ram: pick(FAKE_PROCS_RAM).map((name) => ({ name, value: jitter(1400) })),
  }
}
