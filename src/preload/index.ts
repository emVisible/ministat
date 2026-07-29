import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

const api = {
  getMemoryMsg() {
    return ipcRenderer.invoke('memory')
  },
  getNetworkMsg() {
    return ipcRenderer.invoke('network')
  },
  getCpuMsg() {
    return ipcRenderer.invoke('cpu')
  },
  getConfig() {
    return ipcRenderer.invoke('get-config')
  },
  setConfig(partial: Record<string, unknown>) {
    return ipcRenderer.invoke('set-config', partial)
  },
  onConfigUpdated(callback: (config: Record<string, unknown>) => void) {
    const handler = (_event: Electron.IpcRendererEvent, config: Record<string, unknown>): void =>
      callback(config)
    ipcRenderer.on('config-updated', handler)
    return () => {
      ipcRenderer.removeListener('config-updated', handler)
    }
  },
  getVersion() {
    return ipcRenderer.invoke('get-version')
  },
  resetPosition() {
    return ipcRenderer.invoke('reset-position')
  },
  showContextMenu() {
    return ipcRenderer.invoke('show-context-menu')
  },
  getTopProcesses() {
    return ipcRenderer.invoke('top-processes')
  },
  onWidgetHoverChanged(callback: (hovered: boolean) => void) {
    const handler = (_event: Electron.IpcRendererEvent, hovered: boolean): void =>
      callback(hovered)
    ipcRenderer.on('widget-hover-changed', handler)
    return () => {
      ipcRenderer.removeListener('widget-hover-changed', handler)
    }
  }
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore
  window.electron = electronAPI
  // @ts-ignore
  window.api = api
}
