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
    usedMemPercentage: info.usedMemPercentage,
  }
}

let prevCpu: { idle: number; total: number }[] | null = null

export const getCpuInfo = (): CpuInfo => {
  const cpus = os.cpus()
  const now = cpus.map((c) => {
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
    const { stdout } = await execAsync("route -n get default | grep interface | awk '{print $2}'")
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

export interface ProcInfo {
  pid: number
  name: string
  value: number
}

export interface TopProcesses {
  cpu: ProcInfo[]
  ram: ProcInfo[]
  network: ProcInfo[]
}

let topProcessesCache: { data: TopProcesses; timestamp: number } | null = null
const PROC_CACHE_MS = 2000

export const getTopProcesses = async (): Promise<TopProcesses> => {
  if (topProcessesCache && Date.now() - topProcessesCache.timestamp < PROC_CACHE_MS) {
    return topProcessesCache.data
  }
  const [cpu, ram, network] = await Promise.all([getTopCpuProcs(), getTopRamProcs(), getTopNetworkProcs()])
  const result = { cpu, ram, network }
  topProcessesCache = { data: result, timestamp: Date.now() }
  return result
}

const parseProcLine = (line: string, valueIdx: number, convert?: (v: number) => number): ProcInfo | null => {
  const parts = line.trim().split(/\s+/)
  if (parts.length < 3) return null
  const pid = parseInt(parts[0], 10)
  if (isNaN(pid)) return null
  const rawVal = parseFloat(parts[valueIdx])
  if (isNaN(rawVal)) return null
  const value = convert ? convert(rawVal) : rawVal
  const rawName = parts.slice(valueIdx + 1).join(' ')
  const name =
    rawName
      .replace(/^.*[/\\]/, '')
      .split(/\s+/)[0]
      .substring(0, 40) || 'unknown'
  return { pid, name, value }
}

const getTopCpuProcs = async (): Promise<ProcInfo[]> => {
  try {
    const { stdout } = await execAsync('ps -eo pid=,%cpu=,command= -r 2>/dev/null | head -3')
    return stdout
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((l) => parseProcLine(l, 1))
      .filter((p): p is ProcInfo => p !== null)
  } catch {
    return []
  }
}

const getTopRamProcs = async (): Promise<ProcInfo[]> => {
  try {
    const { stdout } = await execAsync('ps -eo pid=,rss=,command= | sort -rnk2 | head -3')
    return stdout
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((l) => parseProcLine(l, 1, (v) => v / 1024))
      .filter((p): p is ProcInfo => p !== null)
  } catch {
    return []
  }
}

const getTopNetworkProcs = async (): Promise<ProcInfo[]> => {
  try {
    const { stdout } = await execAsync(
      'LC_ALL=C lsof -nP -iTCP -sTCP:ESTABLISHED 2>/dev/null | LC_ALL=C awk \'NR>1{c[$1]++} END{for(p in c) print c[p]"\\t"p}\' | LC_ALL=C sort -rn | head -3',
      { timeout: 5000, encoding: 'buffer' },
    )
    const text = (stdout as Buffer).toString('latin1')
    return text
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((line) => {
        const idx = line.indexOf('\t')
        if (idx === -1) return null
        const value = parseInt(line.substring(0, idx), 10)
        // lsof escapes non-ASCII bytes (e.g. Chinese process names) as \xHH sequences
        const rawName = line.substring(idx + 1)
        const decoded = Buffer.from(
          rawName.replace(/\\x([0-9a-fA-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16))),
          'latin1',
        ).toString('utf8')
        const name = decoded
          .replace(/\uFFFD/g, '')
          .trim()
          .substring(0, 40)
        if (isNaN(value) || !name) return null
        return { pid: 0, name, value }
      })
      .filter((p): p is ProcInfo => p !== null)
  } catch {
    return []
  }
}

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
