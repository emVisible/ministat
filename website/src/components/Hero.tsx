import { useEffect, useRef, useState } from 'react'
import { gsap, prefersReducedMotion } from '../lib/motion'
import { Draggable } from 'gsap/Draggable'
import { Widget } from './Widget'
import { useT } from '../i18n'

gsap.registerPlugin(Draggable)

export function Hero(): React.JSX.Element {
  const { t } = useT()
  const rootRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const widgetRef = useRef<HTMLDivElement>(null)
  const tiltRef = useRef<HTMLDivElement>(null)
  const wordRef = useRef<HTMLHeadingElement>(null)
  const [scale, setScale] = useState(2.7)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 720px)')
    const update = (): void => setScale(mq.matches ? 1.5 : 2.7)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (!rootRef.current) return
    const reduced = prefersReducedMotion()
    let removeMove: (() => void) | undefined

    const ctx = gsap.context(() => {
      gsap.from('.hero-fade', {
        y: 26,
        opacity: 0,
        duration: 1,
        ease: 'power3.out',
        stagger: 0.09,
        delay: 0.35,
      })

      gsap.from(wordRef.current!.querySelectorAll('.wm-ch'), {
        yPercent: 118,
        rotate: 6,
        duration: 1.15,
        ease: 'power4.out',
        stagger: 0.05,
        delay: 0.15,
      })

      if (!reduced) {
        gsap.to('.blob', {
          x: () => gsap.utils.random(-90, 90),
          y: () => gsap.utils.random(-60, 60),
          scale: () => gsap.utils.random(0.85, 1.2),
          duration: 7,
          ease: 'sine.inOut',
          repeat: -1,
          repeatRefresh: true,
          yoyo: true,
        })

        const qx = gsap.quickTo(tiltRef.current, 'rotationY', { duration: 0.6, ease: 'power3.out' })
        const qy = gsap.quickTo(tiltRef.current, 'rotationX', { duration: 0.6, ease: 'power3.out' })
        const onMove = (e: PointerEvent): void => {
          const r = stageRef.current!.getBoundingClientRect()
          const px = (e.clientX - r.left - r.width / 2) / r.width
          const py = (e.clientY - r.top - r.height / 2) / r.height
          qx(px * 14)
          qy(py * -10)
        }
        window.addEventListener('pointermove', onMove)
        removeMove = () => window.removeEventListener('pointermove', onMove)

        Draggable.create(widgetRef.current, {
          type: 'x,y',
          bounds: rootRef.current,
          edgeResistance: 0.72,
          onDragStart: () => gsap.to(widgetRef.current, { scale: 1.04, duration: 0.25 }),
          onDragEnd: () => gsap.to(widgetRef.current, { scale: 1, duration: 0.45, ease: 'elastic.out(1, 0.6)' }),
        })
      }
    }, rootRef)

    return () => {
      removeMove?.()
      ctx.revert()
    }
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'm') {
        e.preventDefault()
        gsap.to(widgetRef.current, {
          opacity: 'toggle',
          scale: 'toggle',
          duration: 0.5,
          ease: 'back.out(1.6)',
        })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <header className="hero" id="top" ref={rootRef}>
      <div className="grid-bg" />
      <div className="blob" data-c="cpu" style={{ width: 480, height: 480, top: '-8%', left: '-6%' }} />
      <div className="blob" data-c="ram" style={{ width: 560, height: 560, bottom: '-18%', right: '-8%' }} />
      <div className="blob" data-c="net" style={{ width: 420, height: 420, top: '30%', left: '55%' }} />

      <div className="hero-center">
        <div className="hero-stage" ref={stageRef}>
          <h1 className="wordmark" ref={wordRef} aria-label="MiniStat">
            {'MiniStat'.split('').map((ch, i) => (
              <span className="wm-mask" key={i}>
                <span className="wm-ch">{ch}</span>
              </span>
            ))}
          </h1>
          <div className="hero-widget" ref={widgetRef}>
            <div className="hero-widget-tilt" ref={tiltRef}>
              <Widget layout="standard" theme="dark" scale={scale} interactive />
            </div>
            <span className="drag-tag mono hero-fade">{t.drag} →</span>
          </div>
        </div>

        <p className="tagline mono hero-fade">{t.tagline}</p>

        <div className="cta-row hero-fade">
          <a
            className="cta"
            href="https://github.com/emVisible/ministat/releases/latest"
            target="_blank"
            rel="noreferrer">
            {t.download}
            <span className="cta-arrow">↓</span>
          </a>
          <span className="chip">
            <span className="chip-dot" />
            <span className="mono">{t.version}</span>
          </span>
          <span className="chip mono">{t.free}</span>
        </div>
      </div>

      <div className="scroll-cue hero-fade">
        <kbd>⌘⇧M</kbd>
        <span className="cue-line" />
        <span className="mono">{t.scroll}</span>
      </div>
    </header>
  )
}
