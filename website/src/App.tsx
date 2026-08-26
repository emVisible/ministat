import { useEffect, useMemo, useState } from 'react'
import { LangContext, detectLang, strings, type Lang } from './i18n'
import { Lenis, prefersReducedMotion } from './lib/motion'
import { telemetry } from './lib/telemetry'
import { Nav } from './components/Nav'
import { Hero } from './components/Hero'
import { MorphSection } from './components/MorphSection'
import { ThemeFlip } from './components/ThemeFlip'
import { Field } from './components/Field'
import { Finale } from './components/Finale'
import './styles/global.scss'
import './styles/widget.scss'
import './styles/sections.scss'

export default function App(): React.JSX.Element {
  const [lang, setLang] = useState<Lang>(() => detectLang())

  const value = useMemo(
    () => ({
      lang,
      t: strings[lang],
      toggle: () =>
        setLang((prev) => {
          const next: Lang = prev === 'en' ? 'zh' : 'en'
          localStorage.setItem('ministat-lang', next)
          document.documentElement.lang = next === 'zh' ? 'zh-CN' : 'en'
          return next
        }),
    }),
    [lang],
  )

  useEffect(() => {
    if (prefersReducedMotion()) return
    const lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1 })
    let rafId = 0
    const loop = (time: number): void => {
      lenis.raf(time)
      rafId = requestAnimationFrame(loop)
    }
    rafId = requestAnimationFrame(loop)
    const onScroll = (): void => telemetry.pulse(Math.min(1, Math.abs(lenis.velocity) / 55))
    lenis.on('scroll', onScroll)
    return () => {
      cancelAnimationFrame(rafId)
      lenis.destroy()
    }
  }, [])

  return (
    <LangContext.Provider value={value}>
      <div className="site">
        <Nav />
        <Hero />
        <MorphSection />
        <ThemeFlip />
        <Field />
        <Finale />
      </div>
    </LangContext.Provider>
  )
}
