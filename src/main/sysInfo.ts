import { ipcMain } from 'electron'
import { getMemoryInfo, getNetworkSpeed, getCpuInfo, getTopProcesses } from './stats'

ipcMain.handle('memory', () => getMemoryInfo())
ipcMain.handle('network', () => getNetworkSpeed())
ipcMain.handle('cpu', () => getCpuInfo())
ipcMain.handle('top-processes', () => getTopProcesses())
