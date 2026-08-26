import { Menu, Tray, BrowserWindow, app, nativeImage } from 'electron'
import { join } from 'path'
import * as fs from 'fs'
import { getConfig, saveConfig, Config } from './config'
import { MemInfo, NetInfo } from './stats'

const formatSpeed = (bytesPerSecond: number, unit?: Config['networkUnit']): string => {
  if (!unit || unit === 'auto') {
    if (bytesPerSecond >= 1024 * 1024 * 1024) return (bytesPerSecond / 1024 / 1024 / 1024).toFixed(2) + ' GB/s'
    if (bytesPerSecond >= 1024 * 1024) return (bytesPerSecond / 1024 / 1024).toFixed(1) + ' MB/s'
    if (bytesPerSecond >= 1024) return (bytesPerSecond / 1024).toFixed(0) + ' KB/s'
    return Math.round(bytesPerSecond) + ' B/s'
  }
  const t = unit === 'G' ? 1024 * 1024 * 1024 : unit === 'M' ? 1024 * 1024 : unit === 'K' ? 1024 : 1
  const suffix = unit === 'B' ? 'B/s' : unit + 'B/s'
  return (bytesPerSecond / t).toFixed(bytesPerSecond >= t * 100 ? 0 : 1) + ' ' + suffix
}

let _tray: Tray | null = null
let _getMainWindow: (() => BrowserWindow | null) | null = null
let _openSettings: (() => void) | null = null
let _trayIconShown: boolean | null = null

const buildMenu = (): Menu => {
  const config = getConfig()
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: `Style: ${config.widgetStyle === 'standard' ? 'Standard' : config.widgetStyle === 'inline' ? 'Inline' : 'Complex'}`,
      enabled: false,
    },
    { type: 'separator' },
    {
      label: config.clickThrough ? 'Disable Click-Through' : 'Enable Click-Through',
      click: () => {
        const updated = saveConfig({ clickThrough: !config.clickThrough })
        const win = _getMainWindow?.()
        if (win && !win.isDestroyed()) {
          win.setIgnoreMouseEvents(updated.clickThrough, { forward: true })
          win.webContents.send('config-updated', updated)
        }
        if (_tray) _tray.setContextMenu(buildMenu())
      },
    },
    {
      label: config.locked ? 'Unlock Position' : 'Lock Position',
      click: () => {
        saveConfig({ locked: !config.locked })
        const win = _getMainWindow?.()
        if (win && !win.isDestroyed()) {
          win.webContents.send('config-updated', getConfig())
        }
        if (_tray) _tray.setContextMenu(buildMenu())
      },
    },
    { type: 'separator' },
    {
      label: 'Settings...',
      click: () => _openSettings?.(),
    },
    { type: 'separator' },
    { label: 'Exit', click: () => app.quit() },
  ]
  return Menu.buildFromTemplate(template)
}

const findResource = (...names: string[]): string => {
  const roots = [
    join(app.getAppPath() + '.unpacked', 'resources'),
    join(__dirname, '../../resources'),
    join(app.getAppPath(), 'resources'),
  ]
  for (const name of names) {
    for (const root of roots) {
      const p = join(root, name)
      if (fs.existsSync(p)) return p
    }
  }
  return ''
}

const createTrayImage = (): Electron.NativeImage => {
  if (process.platform === 'darwin') {
    const iconPath = findResource('icon.png')
    const image = iconPath ? nativeImage.createFromPath(iconPath) : nativeImage.createEmpty()
    if (!image.isEmpty()) {
      const base = image.resize({ width: 16, height: 16 })
      const retina = image.resize({ width: 32, height: 32 })
      if (!retina.isEmpty()) base.addRepresentation({ scaleFactor: 2, buffer: retina.toPNG() })
      return base
    }
    return image
  }
  const iconPath = findResource('icon.png')
  let image = iconPath ? nativeImage.createFromPath(iconPath) : nativeImage.createEmpty()
  if (!image.isEmpty()) image = image.resize({ width: 32, height: 32 })
  return image
}

const applyTrayIconMode = (tray: Tray): void => {
  const showIcon = getConfig().trayShowIcon !== false
  if (showIcon === _trayIconShown) return
  _trayIconShown = showIcon
  tray.setImage(showIcon ? createTrayImage() : nativeImage.createEmpty())
}

const createInstance = (): Tray => {
  _trayIconShown = null
  const image = createTrayImage()

  const tray = new Tray(image)
  tray.setToolTip('MiniStat')
  tray.setContextMenu(buildMenu())
  applyTrayIconMode(tray)
  return tray
}

export const createTray = (getMainWindow: () => BrowserWindow | null, openSettings: () => void): Tray | null => {
  _getMainWindow = getMainWindow
  _openSettings = openSettings
  try {
    _tray = createInstance()
  } catch (e) {
    _tray = null
  }
  return _tray
}

export const setTrayVisible = (visible: boolean): void => {
  if (visible && !_tray) {
    _tray = createInstance()
  } else if (!visible && _tray) {
    _tray.destroy()
    _tray = null
  }
}

export const updateTrayStats = (mem: MemInfo, net: NetInfo, cpu?: { usage: number }): void => {
  if (!_tray) return
  try {
    const config = getConfig()
    applyTrayIconMode(_tray)
    const memPercent = Math.round(mem.usedMemPercentage)
    const memUsed = (mem.usedMemMb / 1024).toFixed(1)
    const memTotal = (mem.totalMemMb / 1024).toFixed(1)
    const cpuPercent = cpu ? Math.round(cpu.usage) : 0
    const downStr = formatSpeed(net.down, config.networkUnit)
    const upStr = formatSpeed(net.up, config.networkUnit)

    const cpuLabel = config.showCPU ? `CPU ${cpuPercent}%` : ''
    const memLabel = config.showRAM ? `RAM ${memPercent}% (${memUsed}/${memTotal} GB)` : ''
    const netLabel = config.showNetwork ? `NET ↓${downStr} ↑${upStr}` : ''
    _tray.setToolTip([cpuLabel, memLabel, netLabel].filter(Boolean).join('\n') || 'MiniStat')

    if (process.platform === 'darwin') {
      const parts: string[] = []
      if (config.showCPU) parts.push(`CPU ${cpuPercent}%`)
      if (config.showRAM) parts.push(`${memPercent}%`)
      if (config.showNetwork) {
        const d = formatSpeed(net.down, config.networkUnit).replace(/\s+\S+$/, '')
        const u = formatSpeed(net.up, config.networkUnit).replace(/\s+\S+$/, '')
        parts.push(`↓${d}  ↑${u}`)
      }
      _tray.setTitle('  ' + parts.join('  '))
    }
  } catch {
    /* keep current title */
  }
}
