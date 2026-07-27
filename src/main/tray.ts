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

const buildMenu = (): Menu => {
  const config = getConfig()
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: `Style: ${config.widgetStyle === 'standard' ? 'Standard' : config.widgetStyle === 'inline' ? 'Inline' : 'Complex'}`,
      enabled: false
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
      }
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
      }
    },
    { type: 'separator' },
    {
      label: 'Settings...',
      click: () => _openSettings?.()
    },
    { type: 'separator' },
    { label: 'Exit', click: () => app.quit() }
  ]
  return Menu.buildFromTemplate(template)
}

const createInstance = (): Tray => {
  let iconPath = join(__dirname, '../../../resources/icon.png')
  if (!fs.existsSync(iconPath)) {
    iconPath = join(app.getAppPath(), 'resources/icon.png')
  }
  console.log('MiniStat: tray icon path =', iconPath, 'exists =', fs.existsSync(iconPath))

  let image: Electron.NativeImage = nativeImage.createEmpty()

  if (fs.existsSync(iconPath)) {
    image = nativeImage.createFromPath(iconPath)
    console.log('MiniStat: loaded icon, empty =', image.isEmpty(), 'size =', image.getSize())
  } else {
    console.warn('MiniStat: icon file not found at:', iconPath)
    console.warn('MiniStat: __dirname =', __dirname, 'appPath =', app.getAppPath())
  }

  if (process.platform === 'darwin') {
    image = image.resize({ width: 18, height: 18 })
  }

  console.log('MiniStat: final icon empty =', image.isEmpty(), 'size =', image.getSize())
  const tray = new Tray(image)
  tray.setToolTip('MiniStat')
  tray.setContextMenu(buildMenu())
  console.log('MiniStat: tray created successfully')
  return tray
}

export const createTray = (
  getMainWindow: () => BrowserWindow | null,
  openSettings: () => void
): Tray | null => {
  _getMainWindow = getMainWindow
  _openSettings = openSettings
  try {
    _tray = createInstance()
    console.log('MiniStat: createTray success, _tray =', !!_tray)
  } catch (e) {
    console.error('MiniStat: failed to create tray', e)
    _tray = null
  }
  return _tray
}

export const setTrayVisible = (visible: boolean): void => {
  console.log('MiniStat: setTrayVisible', visible, '_tray exists =', !!_tray)
  if (visible && !_tray) {
    _tray = createInstance()
  } else if (!visible && _tray) {
    _tray.destroy()
    _tray = null
  }
}

export const updateTrayStats = (mem: MemInfo, net: NetInfo): void => {
  if (!_tray) {
    console.log('MiniStat: updateTrayStats skipped, _tray is null')
    return
  }
  try {
    const config = getConfig()
    const memPercent = Math.round(mem.usedMemPercentage)
    const memUsed = (mem.usedMemMb / 1024).toFixed(1)
    const memTotal = (mem.totalMemMb / 1024).toFixed(1)
    const downStr = formatSpeed(net.down, config.networkUnit)
    const upStr = formatSpeed(net.up, config.networkUnit)

    const memLabel = config.showRAM ? `RAM ${memPercent}% (${memUsed}/${memTotal} GB)` : ''
    const netLabel = config.showNetwork ? `NET ↓${downStr} ↑${upStr}` : ''
    _tray.setToolTip([memLabel, netLabel].filter(Boolean).join('\n') || 'MiniStat')

    if (process.platform === 'darwin') {
      const parts: string[] = []
      if (config.showRAM) parts.push(`${memPercent}%`)
      if (config.showNetwork) {
        const d = formatSpeed(net.down, config.networkUnit).replace(/\s+\S+$/, '')
        const u = formatSpeed(net.up, config.networkUnit).replace(/\s+\S+$/, '')
        parts.push(`↓${d}  ↑${u}`)
      }
      _tray.setTitle('  ' + parts.join('  '))
    }
  } catch { /* keep current title */ }
}
