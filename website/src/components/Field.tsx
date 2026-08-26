import { useEffect, useRef } from 'react'
import { gsap } from '../lib/motion'
import { telemetry, formatSpeed } from '../lib/telemetry'
import { useSyncExternalStore } from 'react'
import { Sparkline } from './Sparkline'
import { useT } from '../i18n'

export function Field(): React.JSX.Element {
  const rootRef = useRef<HTMLElement>(null)
  const s = useSyncExternalStore(telemetry.subscribe, telemetry.getSnapshot)
  const { t } = useT()

  useEffect(() => {
    if (!rootRef.current) return
    const ctx = gsap.context((self) => {
      self.selector?.('[data-speed]').forEach((el: Element) => {
        const speed = parseFloat((el as HTMLElement).dataset.speed ?? '0')
        gsap.fromTo(
          el,
          { yPercent: speed * -26 },
          {
            yPercent: speed * 26,
            ease: 'none',
            scrollTrigger: {
              trigger: rootRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          },
        )
      })
    }, rootRef)
    return () => ctx.revert()
  }, [])

  return (
    <section className="field" ref={rootRef}>
      <div className="section field-grid">
        <div className="field-item fi-cpu" data-speed={-0.5}>
          <span className="fi-label mono">{t.liveLabel}</span>
          <span className="fi-big" style={{ color: 'var(--cpu)' }}>
            {String(Math.round(s.cpu)).padStart(2, '0')}
            <span className="fi-unit">%</span>
          </span>
          <span className="fi-name mono">CPU</span>
        </div>

        <div className="field-item fi-cpu-spark" data-speed={0.8}>
          <Sparkline kind="cpu" color="#f59e0b" />
        </div>

        <div className="field-item fi-ram" data-speed={0.35}>
          <span className="fi-big">
            {s.ramUsed.toFixed(1)}
            <span className="fi-unit">/{s.ramTotal}G</span>
          </span>
          <span className="fi-name mono">RAM</span>
        </div>

        <div className="field-item fi-down" data-speed={-0.9}>
          <span className="fi-big c-down">{formatSpeed(s.down)}</span>
          <span className="fi-name mono">↓ DOWN</span>
          <div className="fi-spark">
            <Sparkline kind="down" color="#4ade80" width={340} height={54} />
          </div>
        </div>

        <div className="field-item fi-up" data-speed={0.6}>
          <span className="fi-big c-up">{formatSpeed(s.up)}</span>
          <span className="fi-name mono">↑ UP</span>
        </div>

        <div className="field-item chip fi-fps mono" data-speed={-0.3}>
          <span className="chip-dot" />
          {s.fps} FPS · {t.scroll}
        </div>
      </div>
    </section>
  )
}
