import { useEffect, useState } from 'react'
import '@renderer/assets/global.scss'

interface MemInfo {
  usedMemMb: number
  totalMemMb: number
  usedMemPercentage: number
}
interface NetInfo {
  down: number
  up: number
}
interface CpuInfo {
  usage: number
}
interface ProcInfo {
  pid: number
  name: string
  value: number
}
interface TopProcesses {
  cpu: ProcInfo[]
  ram: ProcInfo[]
  network: ProcInfo[]
}
interface Config {
  locked: boolean
  updateInterval: number
  opacity: number
  fontSize: number
  showLockIcon: boolean
  theme: 'dark' | 'light'
  showRAM: boolean
  showCPU: boolean
  showNetwork: boolean
  widgetStyle: 'standard' | 'inline' | 'complex'
  accentColor: 'green-blue' | 'monochrome' | 'custom'
  accentDownColor: string
  accentUpColor: string
  borderRadius: number
  networkUnit: 'auto' | 'B' | 'K' | 'M' | 'G'
}

const poll = (fn: () => Promise<void>, interval: number) => {
  let timer: ReturnType<typeof setTimeout> | null = null
  const loop = async (): Promise<void> => {
    /* pause polling while the widget window is hidden (menu bar mode / ⌘⇧M) */
    if (!document.hidden) await fn()
    timer = setTimeout(loop, interval)
  }
  loop()
  return () => {
    if (timer) clearTimeout(timer)
  }
}

const formatSpeed = (bytesPerSecond: number, unit?: 'auto' | 'B' | 'K' | 'M' | 'G'): string => {
  if (!unit || unit === 'auto') {
    if (bytesPerSecond >= 1024 * 1024 * 1024) return (bytesPerSecond / 1024 / 1024 / 1024).toFixed(2) + ' GB/s'
    if (bytesPerSecond >= 1024 * 1024) return (bytesPerSecond / 1024 / 1024).toFixed(1) + ' MB/s'
    if (bytesPerSecond >= 1024) return (bytesPerSecond / 1024).toFixed(0) + ' KB/s'
    return Math.round(bytesPerSecond) + ' B/s'
  }
  const t = unit === 'G' ? 1024 * 1024 * 1024 : unit === 'M' ? 1024 * 1024 : unit === 'K' ? 1024 : 1
  const suffix = unit === 'B' ? 'B/s' : unit + 'B/s'
  return (bytesPerSecond / t).toFixed(bytesPerSecond >= t * 100 ? 0 : 1) + ' ' + suffix
}

/* ── Bar Components ── */

function CpuBar({ usage, height }: { usage: number; height?: number }): JSX.Element {
  const hue = 35 - (usage / 100) * 25
  return (
    <div className="bar cpu" style={{ height }}>
      <div className="bar-fill" style={{ width: `${usage}%`, background: `hsl(${hue}, 85%, 55%)` }} />
    </div>
  )
}

function RamBar({ percent, height }: { percent: number; height?: number }): JSX.Element {
  return (
    <div className="bar ram" style={{ height }}>
      <div className="bar-fill" style={{ width: `${percent}%` }} />
    </div>
  )
}

function NetBar({ down, up, height }: { down: number; up: number; height?: number }): JSX.Element {
  const total = down + up
  const dw = total > 0 ? (down / total) * 100 : 50
  const uw = total > 0 ? (up / total) * 100 : 50
  return (
    <div className="bar net" style={{ height }}>
      <div className="net-fill-down" style={{ width: `${dw}%` }} />
      <div className="net-fill-up" style={{ width: `${uw}%` }} />
    </div>
  )
}

/* ── Process Tooltip ── */

function ProcessTooltip({ data, loading }: { data: TopProcesses | null; loading: boolean }): JSX.Element {
  if (loading) {
    return (
      <div className="tooltip">
        <div className="tooltip-note">Loading...</div>
      </div>
    )
  }
  if (!data || (!data.cpu.length && !data.ram.length && !data.network.length)) {
    return (
      <div className="tooltip">
        <div className="tooltip-note">No data available</div>
      </div>
    )
  }
  return (
    <div className="tooltip">
      {data.cpu.length > 0 && (
        <div className="tooltip-section">
          <div className="tooltip-section-header cpu-h">CPU</div>
          {data.cpu.map((p, i) => (
            <div key={i} className="tooltip-row">
              <span className="tooltip-row-name">{p.name}</span>
              <span className="tooltip-row-value">{p.value.toFixed(1)}%</span>
            </div>
          ))}
        </div>
      )}
      {data.ram.length > 0 && (
        <div className="tooltip-section">
          <div className="tooltip-section-header ram-h">RAM</div>
          {data.ram.map((p, i) => (
            <div key={i} className="tooltip-row">
              <span className="tooltip-row-name">{p.name}</span>
              <span className="tooltip-row-value">
                {p.value >= 1024 ? (p.value / 1024).toFixed(1) + ' GB' : p.value.toFixed(0) + ' MB'}
              </span>
            </div>
          ))}
        </div>
      )}
      {data.network.length > 0 && (
        <div className="tooltip-section">
          <div className="tooltip-section-header net-h">Network</div>
          {data.network.map((p, i) => (
            <div key={i} className="tooltip-row">
              <span className="tooltip-row-name">{p.name}</span>
              <span className="tooltip-row-value">{p.value} conn</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ── Complex Widget (with hover tooltip) ── */

function ComplexWidget({
  config,
  style,
  styleClass,
  cpu,
  cpuPercent,
  memPercent,
  down,
  up,
  downStr,
  upStr,
  locked,
}: {
  config: Config
  style: Record<string, string>
  styleClass: string
  cpu: CpuInfo | null
  cpuPercent: number
  memPercent: number
  down: number
  up: number
  downStr: string
  upStr: string
  locked: boolean
}): JSX.Element {
  const [hovered, setHovered] = useState(false)
  const [topProcs, setTopProcs] = useState<TopProcesses | null>(null)
  const [loadingProcs, setLoadingProcs] = useState(false)

  useEffect(() => {
    return window.api.onWidgetHoverChanged((hover: boolean) => {
      setHovered(hover)
      if (hover) {
        setLoadingProcs(true)
        window.api
          .getTopProcesses()
          .then((data) => {
            setTopProcs(data)
            setLoadingProcs(false)
          })
          .catch(() => {
            setTopProcs(null)
            setLoadingProcs(false)
          })
      }
    })
  }, [])

  const hoverClass = hovered ? ' hovered' : ''

  return (
    <div className={styleClass + hoverClass} style={style}>
      {hovered && <ProcessTooltip data={topProcs} loading={loadingProcs} />}
      <div className="cx-row">
        {config.showCPU && cpu && (
          <>
            <span className="cx-label">CPU</span>
            <CpuBar usage={cpuPercent} height={8} />
            <span className="cx-val">{cpuPercent}%</span>
          </>
        )}
        {config.showRAM && (
          <>
            <span className="cx-label">RAM</span>
            <RamBar percent={memPercent} height={8} />
            <span className="cx-val">{memPercent}%</span>
          </>
        )}
      </div>
      <div className="cx-row">
        {config.showNetwork && (
          <>
            <span className="cx-label">NET</span>
            <NetBar down={down} up={up} height={8} />
            <span className="cx-val down">↓{downStr}</span>
            <span className="cx-val up">↑{upStr}</span>
          </>
        )}
      </div>
      {locked && config.showLockIcon && <span className="lock-icon">🔒</span>}
    </div>
  )
}

/* ── App ── */

function App(): JSX.Element {
  const [memory, setMemory] = useState<MemInfo | null>(null)
  const [network, setNetwork] = useState<NetInfo | null>(null)
  const [cpu, setCpu] = useState<CpuInfo | null>(null)
  const [config, setConfig] = useState<Config | null>(null)

  useEffect(() => {
    window.api.getConfig().then(setConfig)
    const unsub = window.api.onConfigUpdated((cfg) => setConfig(cfg))

    const onContext = (e: MouseEvent) => {
      e.preventDefault()
      window.api.showContextMenu()
    }
    window.addEventListener('contextmenu', onContext)
    return () => {
      unsub()
      window.removeEventListener('contextmenu', onContext)
    }
  }, [])

  useEffect(() => {
    if (!config) return
    return poll(async () => {
      try {
        const cpu = await window.api.getCpuMsg()
        if (cpu) setCpu(cpu)
      } catch {
        /* ignore */
      }
    }, config.updateInterval)
  }, [config?.updateInterval])

  useEffect(() => {
    if (!config) return
    return poll(async () => {
      try {
        const [mem, net] = await Promise.all([window.api.getMemoryMsg(), window.api.getNetworkMsg()])
        setMemory(mem)
        setNetwork(net)
      } catch {
        /* ignore */
      }
    }, config.updateInterval)
  }, [config?.updateInterval])

  if (!config) return <></>

  const memPercent = memory ? Math.round(memory.usedMemPercentage) : 0

  const cpuPercent = cpu?.usage ?? 0
  const down = network?.down ?? 0
  const up = network?.up ?? 0
  const downStr = formatSpeed(down, config.networkUnit)
  const upStr = formatSpeed(up, config.networkUnit)
  const locked = config.locked

  const cssVars: Record<string, string> = {
    '--radius': config.borderRadius + 'px',
  }
  if (config.accentColor === 'monochrome') {
    const mc = config.theme === 'dark' ? '#ffffff' : '#000000'
    cssVars['--down'] = mc
    cssVars['--up'] = mc
  } else if (config.accentColor === 'custom') {
    cssVars['--down'] = config.accentDownColor
    cssVars['--up'] = config.accentUpColor
  }

  const style: Record<string, string> = {
    opacity: String(config.opacity),
    fontSize: config.fontSize + 'px',
    ...cssVars,
  }

  const styleClass = ['widget', config.theme, config.widgetStyle, locked ? 'locked' : ''].filter(Boolean).join(' ')

  /* ── Complex (with hover tooltip) ── */
  if (config.widgetStyle === 'complex') {
    return (
      <ComplexWidget
        config={config}
        style={style}
        styleClass={styleClass}
        cpu={cpu}
        cpuPercent={cpuPercent}
        memPercent={memPercent}
        down={down}
        up={up}
        downStr={downStr}
        upStr={upStr}
        locked={locked}
      />
    )
  }

  /* ── Inline (1 row, pure bars) ── */
  if (config.widgetStyle === 'inline') {
    return (
      <div className={styleClass} style={style}>
        {config.showCPU && cpu && <CpuBar usage={cpuPercent} height={8} />}
        {config.showRAM && <RamBar percent={memPercent} height={8} />}
        {config.showNetwork && (
          <span className="net-text">
            ↓{downStr} ↑{upStr}
          </span>
        )}
        {locked && config.showLockIcon && <span className="lock-icon">🔒</span>}
      </div>
    )
  }

  /* ── Standard (2 rows, pure bars) ── */
  return (
    <div className={styleClass} style={style}>
      {config.showCPU && cpu && <CpuBar usage={cpuPercent} height={8} />}
      <div className="std-split">
        {config.showRAM && <RamBar percent={memPercent} height={8} />}
        {config.showNetwork && (
          <span className="net-text">
            ↓{downStr} ↑{upStr}
          </span>
        )}
      </div>
      {locked && config.showLockIcon && <span className="lock-icon">🔒</span>}
    </div>
  )
}

export default App
