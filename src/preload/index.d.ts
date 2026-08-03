import { ElectronAPI } from '@electron-toolkit/preload'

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
  cores: number[]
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
  alwaysOnTop: boolean
  locked: boolean
  updateInterval: number
  opacity: number
  fontSize: number
  showLockIcon: boolean
  launchAtLogin: boolean
  theme: 'dark' | 'light'
  windowPosition: { x: number; y: number }
  displayMode: 'widget' | 'menubar' | 'both'
  showRAM: boolean
  showCPU: boolean
  showNetwork: boolean
  showTrayIcon: boolean
  trayShowIcon: boolean
  clickThrough: boolean
  widgetStyle: 'standard' | 'inline' | 'complex'
  accentColor: 'green-blue' | 'monochrome' | 'custom'
  accentDownColor: string
  accentUpColor: string
  borderRadius: number
  networkUnit: 'auto' | 'B' | 'K' | 'M' | 'G'
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      getMemoryMsg: () => Promise<MemInfo>
      getNetworkMsg: () => Promise<NetInfo>
      getCpuMsg: () => Promise<CpuInfo>
      getConfig: () => Promise<Config>
      setConfig: (partial: Partial<Config>) => Promise<Config>
      onConfigUpdated: (callback: (config: Config) => void) => () => void
      getVersion: () => Promise<string>
      resetPosition: () => Promise<{ x: number; y: number }>
      showContextMenu: () => Promise<void>
      getTopProcesses: () => Promise<TopProcesses>
      onWidgetHoverChanged: (callback: (hovered: boolean) => void) => () => void
    }
  }
}
