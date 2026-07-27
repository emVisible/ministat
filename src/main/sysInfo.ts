import { ipcMain } from 'electron'
import { getMemoryInfo, getNetworkSpeed, getCpuInfo } from './stats'

ipcMain.handle('memory', () => getMemoryInfo())
ipcMain.handle('network', () => getNetworkSpeed())
ipcMain.handle('cpu', () => getCpuInfo())
