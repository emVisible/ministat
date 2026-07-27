import osu from 'node-os-utils'
import os from 'os'
import { exec } from 'child_process'
import { promisify } from 'util'

const execAsync = promisify(exec)

export interface MemInfo {
  usedMemMb: number
  totalMemMb: number
  usedMemPercentage: number
}

export interface NetInfo {
  down: number
  up: number
}

export interface CpuInfo {
  usage: number
  cores: number[]
}

export const getMemoryInfo = async (): Promise<MemInfo> => {
  const info = await osu.mem.info()
  return {
    usedMemMb: info.usedMemMb,
    totalMemMb: info.totalMemMb,
    usedMemPercentage: info.usedMemPercentage
  }
}

let prevCpu: { idle: number; total: number }[] | null = null

export const getCpuInfo = (): CpuInfo => {
  const cpus = os.cpus()
  const now = cpus.map(c => {
    const times = c.times
    const total = times.user + times.nice + times.sys + times.idle + times.irq
    return { idle: times.idle, total }
  })

  if (!prevCpu) {
    prevCpu = now
    return { usage: 0, cores: cpus.map(() => 0) }
  }

  const cores = now.map((n, i) => {
    const p = prevCpu![i] || n
    const deltaTotal = Math.max(n.total - p.total, 1)
    const deltaIdle = n.idle - p.idle
    return Math.round(Math.max(0, (1 - deltaIdle / deltaTotal) * 100))
  })

  prevCpu = now
  const usage = Math.round(cores.reduce((a, b) => a + b, 0) / cores.length)
  return { usage, cores }
}

let defaultIface = 'en0'
let prevNet: { ib: number; ob: number; ts: number } | null = null

const detectInterface = async (): Promise<void> => {
  try {
    const { stdout } = await execAsync(
      "route -n get default | grep interface | awk '{print $2}'"
    )
    const iface = stdout.trim()
    if (iface) defaultIface = iface
  } catch {
    /* keep en0 */
  }
}

const readBytes = async (): Promise<{ ib: number; ob: number }> => {
  const { stdout } = await execAsync(`netstat -b -I ${defaultIface}`)
  for (const line of stdout.trim().split('\n')) {
    const p = line.trim().split(/\s+/)
    if (p[0] === defaultIface && p.length >= 10 && p[2]?.startsWith('<Link')) {
      return { ib: parseInt(p[6], 10) || 0, ob: parseInt(p[9], 10) || 0 }
    }
  }
  return { ib: 0, ob: 0 }
}

export const initNetwork = detectInterface

export const getNetworkSpeed = async (): Promise<NetInfo> => {
  try {
    const { ib, ob } = await readBytes()
    const now = Date.now()
    if (!prevNet) {
      prevNet = { ib, ob, ts: now }
      return { down: 0, up: 0 }
    }
    const elapsed = (now - prevNet.ts) / 1000
    const down = elapsed > 0 ? Math.max(0, (ib - prevNet.ib) / elapsed) : 0
    const up = elapsed > 0 ? Math.max(0, (ob - prevNet.ob) / elapsed) : 0
    prevNet = { ib, ob, ts: now }
    return { down, up }
  } catch {
    return { down: 0, up: 0 }
  }
}
