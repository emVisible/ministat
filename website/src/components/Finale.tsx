import { useEffect, useState } from 'react'
import { telemetry, formatSpeed } from '../lib/telemetry'
import { useSyncExternalStore } from 'react'
import { useT } from '../i18n'

function MenuBar(): React.JSX.Element {
  const s = useSyncExternalStore(telemetry.subscribe, telemetry.getSnapshot)
  const [clock, setClock] = useState('')

  useEffect(() => {
    const update = (): void => setClock(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
    update()
    const id = setInterval(update, 10_000)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="menubar mono">
      <div className="menubar-left">
        <svg width="14" height="14" viewBox="0 0 64 64" aria-hidden>
          <rect x="12" y="30" width="10" height="16" rx="3" fill="var(--cpu)" />
          <rect x="27" y="20" width="10" height="26" rx="3" fill="var(--ram)" />
          <rect x="42" y="36" width="10" height="10" rx="3" fill="var(--down)" />
        </svg>
        <strong>MiniStat</strong>
      </div>
      <div className="menubar-right">
        <span>CPU {String(Math.round(s.cpu)).padStart(2, '0')}%</span>
        <span className="c-down">↓{formatSpeed(s.down)}</span>
        <span>{s.fps} FPS</span>
        <span>{clock}</span>
      </div>
    </div>
  )
}

export function Finale(): React.JSX.Element {
  const { t } = useT()

  return (
    <section className="finale">
      <MenuBar />
      <div className="finale-center section">
        <a
          className="cta cta-xl"
          href="https://github.com/emVisible/ministat/releases/latest"
          target="_blank"
          rel="noreferrer">
          {t.download}
          <span className="cta-arrow">↓</span>
        </a>
        <span className="chip finale-chip">
          <span className="chip-dot" />
          <span className="mono">{t.version}</span>
        </span>
      </div>
      <footer className="footer section">
        <span className="mono">© 2026 MiniStat</span>
        <span className="mono">{t.madeBy}</span>
        <a className="mono footer-link" href="https://github.com/emVisible/ministat" target="_blank" rel="noreferrer">
          {t.source} →
        </a>
      </footer>
    </section>
  )
}
