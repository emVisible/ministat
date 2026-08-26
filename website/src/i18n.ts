import { createContext, useContext } from 'react'

export type Lang = 'en' | 'zh'

export const strings = {
  en: {
    tagline: 'Your machine, at a glance.',
    download: 'Download for macOS',
    source: 'Source',
    drag: 'drag me',
    scroll: 'scroll',
    dark: 'Dark',
    light: 'Light',
    standard: 'Standard',
    inline: 'Inline',
    complex: 'Complex',
    liveLabel: 'measuring this visit',
    version: 'v1.2.2 · macOS 10.15+',
    free: 'free · open source',
    madeBy: 'Crafted by emVisible',
  },
  zh: {
    tagline: '你的机器，一眼可见。',
    download: '下载 macOS 版',
    source: '源代码',
    drag: '拖我试试',
    scroll: '滚动',
    dark: '深色',
    light: '浅色',
    standard: '标准',
    inline: '极简',
    complex: '丰富',
    liveLabel: '正在测量这次访问',
    version: 'v1.2.2 · macOS 10.15+',
    free: '免费 · 开源',
    madeBy: 'emVisible 出品',
  },
} as const

export type StringKey = keyof (typeof strings)['en']
export type Strings = Record<StringKey, string>

export const detectLang = (): Lang => {
  const saved = localStorage.getItem('ministat-lang')
  if (saved === 'en' || saved === 'zh') return saved
  return navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en'
}

export const LangContext = createContext<{ lang: Lang; t: Strings; toggle: () => void }>({
  lang: 'en',
  t: strings.en,
  toggle: () => {},
})

export const useT = (): { lang: Lang; t: Strings; toggle: () => void } => useContext(LangContext)
