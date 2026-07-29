import { app, shell, BrowserWindow, globalShortcut, Menu, ipcMain, screen } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import './sysInfo'
import { createTray, updateTrayStats, setTrayVisible } from './tray'
import { loadConfig, registerConfigIPC, getConfig, saveConfig } from './config'
import { initNetwork, getMemoryInfo, getNetworkSpeed } from './stats'

let mainWindow: BrowserWindow | null = null
let settingsWindow: BrowserWindow | null = null

const getMainWindow = (): BrowserWindow | null => mainWindow

const resolveWidgetHeight = (style: string): number => {
  if (style === 'inline') return 22
  if (style === 'complex') return 42
  return 32
}

const createWindow = (): void => {
  const config = loadConfig()

  const h0 = config.widgetStyle === 'inline' ? 22 : config.widgetStyle === 'complex' ? 42 : 32
  const w0 = config.widgetStyle === 'inline' ? 200 : config.widgetStyle === 'complex' ? 230 : 200

  mainWindow = new BrowserWindow({
    width: w0,
    height: h0,
    minHeight: 46,
    minWidth: 80,
    x: config.windowPosition?.x ?? 1750,
    y: config.windowPosition?.y ?? 900,
    show: config.displayMode !== 'menubar',
    skipTaskbar: true,
    resizable: false,
    autoHideMenuBar: true,
    alwaysOnTop: config.alwaysOnTop,
    transparent: true,
    backgroundColor: '#00000000',
    frame: false,
    hasShadow: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  if (config.clickThrough) {
    mainWindow.setIgnoreMouseEvents(true, { forward: true })
  }

  mainWindow.on('ready-to-show', () => {
    if (config.displayMode !== 'menubar') mainWindow?.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

const createSettingsWindow = (): void => {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.focus()
    return
  }

  settingsWindow = new BrowserWindow({
    width: 660,
    height: 700,
    resizable: true,
    title: 'MiniStat Settings',
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  settingsWindow.on('closed', () => {
    settingsWindow = null
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    settingsWindow.loadURL(process.env['ELECTRON_RENDERER_URL'] + '#settings')
  } else {
    settingsWindow.loadFile(join(__dirname, '../renderer/index.html'), { hash: 'settings' })
  }
}

if (process.platform === 'darwin') {
  app.dock?.hide()
}

app.whenReady().then(async () => {
  electronApp.setAppUserModelId('com.electron')

  createTray(getMainWindow, createSettingsWindow)

  await initNetwork()
  registerConfigIPC(getMainWindow, () => {
    const c = getConfig()
    setTrayVisible(c.showTrayIcon && c.displayMode !== 'widget')
  })

  createWindow()

  getMemoryInfo().then((mem) =>
    getNetworkSpeed().then((net) => updateTrayStats(mem, net))
  )

  ipcMain.handle('show-context-menu', () => {
    const win = getMainWindow()
    if (!win || win.isDestroyed()) return
    const cfg = getConfig()
    const menu = Menu.buildFromTemplate([
      {
        label: cfg.locked ? 'Unlock Position' : 'Lock Position',
        click: () => {
          const updated = saveConfig({ locked: !cfg.locked })
          win.webContents.send('config-updated', updated)
        }
      },
      {
        label: cfg.clickThrough ? 'Disable Click-Through' : 'Enable Click-Through',
        click: () => {
          const updated = saveConfig({ clickThrough: !cfg.clickThrough })
          if (updated.clickThrough) {
            win.setIgnoreMouseEvents(true, { forward: true })
          } else {
            win.setIgnoreMouseEvents(false)
          }
          win.webContents.send('config-updated', updated)
        }
      },
      { type: 'separator' },
      { label: 'Settings...', click: () => createSettingsWindow() },
      { type: 'separator' },
      { label: 'Exit', click: () => app.quit() }
    ])
    menu.popup({ window: win })
  })

  let widgetHovered = false

  const checkHover = (): void => {
    const win = getMainWindow()
    if (!win || win.isDestroyed() || !win.isVisible()) {
      if (widgetHovered) {
        widgetHovered = false
        win?.webContents.send('widget-hover-changed', false)
      }
      return
    }
    const cfg = getConfig()
    if (cfg.widgetStyle !== 'complex' || cfg.clickThrough) {
      if (widgetHovered) {
        widgetHovered = false
        win.webContents.send('widget-hover-changed', false)
        const bounds = win.getBounds()
        win.setBounds({ x: bounds.x, y: bounds.y + 260, width: bounds.width, height: resolveWidgetHeight(cfg.widgetStyle) }, true)
      }
      return
    }
    const mousePos = screen.getCursorScreenPoint()
    const bounds = win.getBounds()
    const inside = mousePos.x >= bounds.x && mousePos.x <= bounds.x + bounds.width &&
                   mousePos.y >= bounds.y && mousePos.y <= bounds.y + bounds.height
    if (inside && !widgetHovered) {
      widgetHovered = true
      const bounds = win.getBounds()
      const baseH = resolveWidgetHeight(cfg.widgetStyle)
      win.setBounds({ x: bounds.x, y: bounds.y - 260, width: bounds.width, height: baseH + 260 }, true)
      win.webContents.send('widget-hover-changed', true)
    } else if (!inside && widgetHovered) {
      widgetHovered = false
      const bounds = win.getBounds()
      win.setBounds({ x: bounds.x, y: bounds.y + 260, width: bounds.width, height: resolveWidgetHeight(cfg.widgetStyle) }, true)
      win.webContents.send('widget-hover-changed', false)
    }
  }

  globalShortcut.register('CommandOrControl+Shift+M', () => {
    const win = getMainWindow()
    if (!win || win.isDestroyed()) return
    if (win.isVisible()) win.hide(); else win.show()
  })

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  setInterval(async () => {
    try {
      const [mem, net] = await Promise.all([getMemoryInfo(), getNetworkSpeed()])
      updateTrayStats(mem, net)
    } catch { /* ignore */ }
  }, getConfig().updateInterval)

  setInterval(checkHover, 250)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('will-quit', () => {
  globalShortcut.unregisterAll()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
