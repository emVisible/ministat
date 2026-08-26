import { useEffect, useRef, useState } from 'react'
import { gsap } from '../lib/motion'
import { Widget } from './Widget'
import { useT } from '../i18n'

const LAYOUTS = ['standard', 'inline', 'complex'] as const

const useWidgetScale = (desktop: number): number => {
  const [scale, setScale] = useState(desktop)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 720px)')
    const update = (): void => setScale(mq.matches ? Math.max(1.35, desktop * 0.52) : desktop)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [desktop])
  return scale
}

export function MorphSection(): React.JSX.Element {
  const rootRef = useRef<HTMLElement>(null)
  const scale = useWidgetScale(3.1)
  const { t } = useT()

  useEffect(() => {
    if (!rootRef.current) return
    const ctx = gsap.context((self) => {
      const items = self.selector?.('.morph-item') ?? []
      const nums = self.selector?.('.morph-num') ?? []

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: rootRef.current,
          start: 'top top',
          end: '+=260%',
          pin: true,
          scrub: 0.6,
          anticipatePin: 1,
        },
      })

      LAYOUTS.forEach((_, i) => {
        if (i === 0) {
          tl.to({}, { duration: 0.55 })
        }
        if (i > 0) {
          tl.to(items[i - 1], {
            autoAlpha: 0,
            y: -70,
            rotate: -2,
            filter: 'blur(10px)',
            duration: 0.45,
            ease: 'power2.in',
          })
            .to(nums[i - 1], { autoAlpha: 0, duration: 0.35 }, '<')
            .fromTo(
              items[i],
              { autoAlpha: 0, y: 90, rotate: 2.5, filter: 'blur(10px)' },
              { autoAlpha: 1, y: 0, rotate: 0, filter: 'blur(0px)', duration: 0.55, ease: 'power3.out' },
              '-=0.18',
            )
            .fromTo(nums[i], { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.45 }, '<')
        }
        if (i < LAYOUTS.length - 1) tl.to({}, { duration: 0.55 })
      })

      gsap.to('.rail-dot', {
        yPercent: 900,
        ease: 'none',
        scrollTrigger: {
          trigger: rootRef.current,
          start: 'top top',
          end: '+=260%',
          scrub: true,
        },
      })
    }, rootRef)
    return () => ctx.revert()
  }, [])

  return (
    <section className="morph" ref={rootRef}>
      <div className="morph-pin">
        <div className="morph-inner section">
          {LAYOUTS.map((layout, i) => (
            <div className={`morph-item ${i === 0 ? 'is-active' : ''}`} key={layout}>
              <span className="morph-num mono">0{i + 1}</span>
              <Widget layout={layout} theme="dark" scale={scale} />
              <span className="morph-label mono">{t[layout]}</span>
            </div>
          ))}
        </div>
        <div className="morph-rail" aria-hidden>
          <span className="rail-dot" />
        </div>
      </div>
    </section>
  )
}
