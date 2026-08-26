import { useSyncExternalStore, useState } from 'react'
import { telemetry, formatSpeed, fakeTopProcs } from '../lib/telemetry'

type Layout = 'standard' | 'inline' | 'complex'

const DIMS: Record<Layout, { w: number; h: number }> = {
  standard: { w: 200, h: 32 },
  inline: { w: 200, h: 22 },
  complex: { w: 230, h: 42 },
}

function CpuBar({ usage }: { usage: number }): React.JSX.Element {
  const hue = 35 - (usage / 100) * 25
  return (
    <div className="msw-bar msw-cpu">
      <div className="msw-bar-fill" style={{ width: `${usage}%`, background: `hsl(${hue}, 85%, 55%)` }} />
    </div>
  )
}

function RamBar({ percent }: { percent: number }): React.JSX.Element {
  return (
    <div className="msw-bar msw-ram">
      <div className="msw-bar-fill" style={{ width: `${percent}%` }} />
    </div>
  )
}

function NetBar({ down, up }: { down: number; up: number }): React.JSX.Element {
  const total = down + up
  const dw = total > 0 ? (down / total) * 100 : 50
  const uw = total > 0 ? (up / total) * 100 : 50
  return (
    <div className="msw-bar msw-net">
      <div className="msw-net-down" style={{ width: `${dw}%` }} />
      <div className="msw-net-up" style={{ width: `${uw}%` }} />
    </div>
  )
}

function Tooltip(): React.JSX.Element {
  const [data] = useState(fakeTopProcs)
  return (
    <div className="msw-tooltip">
      <div className="msw-tooltip-section">
        <div className="msw-tooltip-h msw-h-cpu">CPU</div>
        {data.cpu.map((p) => (
          <div key={p.name} className="msw-tooltip-row">
            <span className="msw-tooltip-name">{p.name}</span>
            <span className="msw-tooltip-val">{p.value.toFixed(1)}%</span>
          </div>
        ))}
      </div>
      <div className="msw-tooltip-section">
        <div className="msw-tooltip-h msw-h-ram">RAM</div>
        {data.ram.map((p) => (
          <div key={p.name} className="msw-tooltip-row">
            <span className="msw-tooltip-name">{p.name}</span>
            <span className="msw-tooltip-val">{(p.value / 1024).toFixed(1)} GB</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export interface WidgetProps {
  layout?: Layout
  theme?: 'dark' | 'light'
  scale?: number
  interactive?: boolean
  className?: string
}

export function Widget({
  layout = 'standard',
  theme = 'dark',
  scale = 1,
  interactive = false,
  className = '',
}: WidgetProps): React.JSX.Element {
  const s = useSyncExternalStore(telemetry.subscribe, telemetry.getSnapshot)
  const [hovered, setHovered] = useState(false)
  const dim = DIMS[layout]
  const downStr = formatSpeed(s.down)
  const upStr = formatSpeed(s.up)

  const inner = (
    <div
      className={`msw-widget ${theme} ${layout} ${className}`}
      onMouseEnter={interactive ? () => setHovered(true) : undefined}
      onMouseLeave={interactive ? () => setHovered(false) : undefined}>
      {interactive && hovered && layout === 'complex' && <Tooltip />}
      {layout === 'standard' && (
        <>
          <CpuBar usage={s.cpu} />
          <div className="msw-split">
            <RamBar percent={s.ram} />
            <span className="msw-net-text">
              ↓{downStr} ↑{upStr}
            </span>
          </div>
        </>
      )}
      {layout === 'inline' && (
        <>
          <CpuBar usage={s.cpu} />
          <RamBar percent={s.ram} />
          <span className="msw-net-text">
            ↓{downStr} ↑{upStr}
          </span>
        </>
      )}
      {layout === 'complex' && (
        <>
          <div className="msw-cx-row">
            <span className="msw-cx-label">CPU</span>
            <CpuBar usage={s.cpu} />
            <span className="msw-cx-val">{Math.round(s.cpu)}%</span>
            <span className="msw-cx-label">RAM</span>
            <RamBar percent={s.ram} />
            <span className="msw-cx-val">{Math.round(s.ram)}%</span>
          </div>
          <div className="msw-cx-row">
            <span className="msw-cx-label">NET</span>
            <NetBar down={s.down} up={s.up} />
            <span className="msw-cx-val msw-down">↓{downStr}</span>
            <span className="msw-cx-val msw-up">↑{upStr}</span>
          </div>
        </>
      )}
    </div>
  )

  if (scale === 1) return inner
  return (
    <div style={{ width: dim.w * scale, height: dim.h * scale }}>
      <div style={{ transform: `scale(${scale})`, transformOrigin: 'top left', width: dim.w, height: dim.h }}>
        {inner}
      </div>
    </div>
  )
}
