import { app, shell, BrowserWindow, globalShortcut, Menu, ipcMain, screen } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import './sysInfo'
import { createTray, updateTrayStats, setTrayVisible } from './tray'
import { loadConfig, registerConfigIPC, getConfig, saveConfig } from './config'
import { initNetwork, getMemoryInfo, getNetworkSpeed, getCpuInfo } from './stats'

let mainWindow: BrowserWindow | null = null
let settingsWindow: BrowserWindow | null = null

/* single-instance guarantee: a second launch focuses the running instance
   instead of starting a duplicate widget/tray/settings stack */
const gotTheLock = app.requestSingleInstanceLock()
if (!gotTheLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (settingsWindow && !settingsWindow.isDestroyed()) {
      settingsWindow.show()
      settingsWindow.focus()
      return
    }
    const win = mainWindow
    if (win && !win.isDestroyed()) {
      if (getConfig().displayMode !== 'menubar') {
        win.show()
        win.focus()
      }
    }
  })
}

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
    title: 'MiniStat',
    minHeight: 42,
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
      sandbox: false,
    },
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
    width: 780,
    height: 700,
    resizable: true,
    title: 'MiniStat Settings',
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
    },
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
  electronApp.setAppUserModelId('com.ministat.app')

  createTray(getMainWindow, createSettingsWindow)

  await initNetwork()
  registerConfigIPC(getMainWindow, () => {
    const c = getConfig()
    setTrayVisible(c.showTrayIcon && c.displayMode !== 'widget')
  })

  createWindow()

  getMemoryInfo().then((mem) => getNetworkSpeed().then((net) => updateTrayStats(mem, net, getCpuInfo())))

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
        },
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
        },
      },
      { type: 'separator' },
      { label: 'Settings...', click: () => createSettingsWindow() },
      { type: 'separator' },
      { label: 'Exit', click: () => app.quit() },
    ])
    menu.popup({ window: win })
  })

  let widgetHovered = false
  let hoverAnimTimer: ReturnType<typeof setInterval> | null = null

  const animateWidgetBounds = (
    win: BrowserWindow,
    to: { x: number; y: number; width: number; height: number },
    duration = 180,
    onDone?: () => void,
  ): void => {
    if (hoverAnimTimer) {
      clearInterval(hoverAnimTimer)
      hoverAnimTimer = null
    }
    const from = win.getBounds()
    const start = Date.now()
    hoverAnimTimer = setInterval(() => {
      const t = Math.min(1, (Date.now() - start) / duration)
      const ease = 1 - Math.pow(1 - t, 3)
      const x = from.x + (to.x - from.x) * ease
      const y = from.y + (to.y - from.y) * ease
      const width = from.width + (to.width - from.width) * ease
      const height = from.height + (to.height - from.height) * ease
      win.setBounds({ x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) })
      if (t >= 1 && hoverAnimTimer) {
        clearInterval(hoverAnimTimer)
        hoverAnimTimer = null
        onDone?.()
      }
    }, 16)
  }

  const setWidgetExpanded = (expanded: boolean): void => {
    const win = getMainWindow()
    if (!win || win.isDestroyed()) return
    const cfg = getConfig()
    if (expanded) {
      if (cfg.widgetStyle !== 'complex' || cfg.clickThrough || widgetHovered) return
      widgetHovered = true
      const bounds = win.getBounds()
      const baseH = resolveWidgetHeight(cfg.widgetStyle)
      animateWidgetBounds(win, { x: bounds.x, y: bounds.y - 260, width: bounds.width, height: baseH + 260 }, 180, () =>
        win.webContents.send('widget-hover-changed', true),
      )
    } else {
      if (!widgetHovered) return
      widgetHovered = false
      const bounds = win.getBounds()
      win.webContents.send('widget-hover-changed', false)
      animateWidgetBounds(win, {
        x: bounds.x,
        y: bounds.y + 260,
        width: bounds.width,
        height: resolveWidgetHeight(cfg.widgetStyle),
      })
    }
  }

  /* hover detection in the main process: renderer mouse events are unreliable
     here (the unlocked widget is a drag region where events are consumed by the
     OS, and window resizes can synthesize spurious enter/leave events), so poll
     the cursor position and debounce the state to avoid any oscillation */
  let hoverVotes = 0
  setInterval(() => {
    const win = getMainWindow()
    if (!win || win.isDestroyed() || !win.isVisible()) return
    const cfg = getConfig()
    /* hover/top-processes are widget-only features: skip entirely in menu bar mode */
    if (cfg.displayMode === 'menubar' || cfg.widgetStyle !== 'complex' || cfg.clickThrough) return
    const mousePos = screen.getCursorScreenPoint()
    const bounds = win.getBounds()
    const inside =
      mousePos.x >= bounds.x &&
      mousePos.x <= bounds.x + bounds.width &&
      mousePos.y >= bounds.y &&
      mousePos.y <= bounds.y + bounds.height
    hoverVotes = inside ? Math.min(hoverVotes + 1, 3) : Math.max(hoverVotes - 1, -3)
    if (hoverVotes === 3 && !widgetHovered) {
      setWidgetExpanded(true)
      hoverVotes = 0
    } else if (hoverVotes === -3 && widgetHovered) {
      setWidgetExpanded(false)
      hoverVotes = 0
    }
  }, 50)

  globalShortcut.register('CommandOrControl+Shift+M', () => {
    const win = getMainWindow()
    if (!win || win.isDestroyed()) return
    if (win.isVisible()) win.hide()
    else win.show()
  })

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  setInterval(async () => {
    try {
      const [mem, net] = await Promise.all([getMemoryInfo(), getNetworkSpeed()])
      updateTrayStats(mem, net, getCpuInfo())
    } catch {
      /* ignore */
    }
  }, getConfig().updateInterval)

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
