import { app, ipcMain, BrowserWindow } from 'electron'
import * as fs from 'fs'
import * as path from 'path'

export interface Config {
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

const defaultConfig: Config = {
  alwaysOnTop: true,
  locked: true,
  updateInterval: 1000,
  opacity: 1,
  fontSize: 13,
  showLockIcon: true,
  launchAtLogin: false,
  theme: 'dark',
  windowPosition: { x: 1750, y: 900 },
  displayMode: 'both',
  showRAM: true,
  showCPU: true,
  showNetwork: true,
  showTrayIcon: true,
  trayShowIcon: true,
  clickThrough: false,
  widgetStyle: 'standard',
  accentColor: 'green-blue',
  accentDownColor: '#4ade80',
  accentUpColor: '#60a5fa',
  borderRadius: 12,
  networkUnit: 'M'
}

let config: Config = { ...defaultConfig }

const configPath = () => path.join(app.getPath('userData'), 'config.json')

export const loadConfig = (): Config => {
  try {
    const raw = fs.readFileSync(configPath(), 'utf-8')
    config = { ...defaultConfig, ...JSON.parse(raw) }
  } catch {
    config = { ...defaultConfig }
  }
  return config
}

export const saveConfig = (partial: Partial<Config>): Config => {
  config = { ...config, ...partial }
  fs.writeFileSync(configPath(), JSON.stringify(config, null, 2))
  return config
}

export const getConfig = (): Config => ({ ...config })

export const registerConfigIPC = (
  getMainWindow: () => BrowserWindow | null,
  onTrayConfigChanged?: () => void
): void => {
  ipcMain.handle('get-config', () => getConfig())

  ipcMain.handle('set-config', (_e, partial: Partial<Config>) => {
    if (partial.launchAtLogin !== undefined) {
      app.setLoginItemSettings({ openAtLogin: partial.launchAtLogin })
    }
    const updated = saveConfig(partial)
    const win = getMainWindow()
    if (win && !win.isDestroyed()) {
      if (partial.alwaysOnTop !== undefined) win.setAlwaysOnTop(updated.alwaysOnTop)
      if (partial.clickThrough !== undefined) win.setIgnoreMouseEvents(updated.clickThrough, { forward: true })
      if (partial.windowPosition) win.setPosition(updated.windowPosition.x, updated.windowPosition.y)
      if (partial.displayMode !== undefined) {
        if (updated.displayMode === 'menubar') win.hide(); else win.show()
      }
      if (partial.widgetStyle !== undefined) {
        const h = updated.widgetStyle === 'inline' ? 22 : updated.widgetStyle === 'complex' ? 55 : 46
        const w = updated.widgetStyle === 'inline' ? 300 : updated.widgetStyle === 'complex' ? 260 : 240
        win.setSize(w, h)
      }
      win.webContents.send('config-updated', updated)
    }
    if (
      partial.showTrayIcon !== undefined ||
      partial.displayMode !== undefined
    ) {
      onTrayConfigChanged?.()
    }
    return updated
  })

  ipcMain.handle('reset-position', () => {
    const pos = defaultConfig.windowPosition
    const win = getMainWindow()
    if (win && !win.isDestroyed()) win.setPosition(pos.x, pos.y)
    saveConfig({ windowPosition: pos })
    return pos
  })

  ipcMain.handle('get-version', () => app.getVersion())
}
