import { useEffect, useRef, useState } from 'react'
import { ScrollTrigger } from '../lib/motion'
import { Widget } from './Widget'
import { useT } from '../i18n'

const useFlipScale = (): number => {
  const [scale, setScale] = useState(2.2)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 720px)')
    const update = (): void => setScale(mq.matches ? 1.4 : 2.2)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])
  return scale
}

export function ThemeFlip(): React.JSX.Element {
  const rootRef = useRef<HTMLElement>(null)
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const scale = useFlipScale()
  const { t } = useT()

  useEffect(() => {
    if (!rootRef.current) return
    const apply = (next: 'dark' | 'light'): void => {
      setTheme(next)
      document.documentElement.dataset.theme = next
    }
    const st = ScrollTrigger.create({
      trigger: rootRef.current,
      start: 'top 58%',
      onEnter: () => apply('light'),
      onEnterBack: () => apply('light'),
      onLeaveBack: () => apply('dark'),
    })
    return () => {
      st.kill()
      document.documentElement.dataset.theme = 'dark'
    }
  }, [])

  return (
    <section className="flip" ref={rootRef}>
      <div className="flip-inner section">
        <span className={`flip-word flip-dark mono ${theme === 'dark' ? 'on' : ''}`}>{t.dark}</span>
        <div className="flip-widget">
          <Widget layout="standard" theme={theme} scale={scale} />
        </div>
        <span className={`flip-word flip-light mono ${theme === 'light' ? 'on' : ''}`}>{t.light}</span>
      </div>
    </section>
  )
}
