import { useEffect, useState } from 'react'
import './settings.scss'

interface Config {
  alwaysOnTop: boolean
  locked: boolean
  updateInterval: number
  opacity: number
  fontSize: number
  showLockIcon: boolean
  launchAtLogin: boolean
  theme: 'dark' | 'light'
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

const isMac = navigator.userAgent.includes('Mac OS X')

const update = (config: Config | null, setConfig: (c: Config) => void, partial: Record<string, unknown>): void => {
  const winApi = (window as any).api as any
  winApi.setConfig(partial)
  if (config) setConfig({ ...config, ...partial } as Config)
}

function Settings(): JSX.Element {
  const [config, setConfig] = useState<Config | null>(null)
  const [version, setVersion] = useState('')

  useEffect(() => {
    document.body.classList.add('settings-mode')
    return () => document.body.classList.remove('settings-mode')
  }, [])

  useEffect(() => {
    window.api.getConfig().then(setConfig as any)
    window.api.getVersion().then(setVersion)
  }, [])

  const upd = (partial: Record<string, unknown>) => update(config, setConfig as any, partial)

  if (!config) return <></>

  const isWidget = config.displayMode !== 'menubar'

  return (
    <div className="settings">
      <h1>Settings</h1>

      <div className="grid">
        {/* ── Column 1: Display ── */}
        <div className="col">
          {isWidget && (
            <div className="section">
              <div className="section-title">Layout</div>
              <div className="layout-picker">
                {(['standard', 'inline', 'complex'] as const).map((style) => (
                  <button
                    key={style}
                    className={`layout-btn ${config.widgetStyle === style ? 'active' : ''}`}
                    onClick={() => upd({ widgetStyle: style })}>
                    <span className="layout-icon">
                      {style === 'standard' && (
                        <svg viewBox="0 0 40 20">
                          <rect x="0" y="0" width="40" height="8" rx="2" fill="currentColor" opacity="0.4" />
                          <rect x="0" y="11" width="19" height="7" rx="2" fill="currentColor" opacity="0.6" />
                          <rect x="21" y="11" width="19" height="7" rx="2" fill="currentColor" opacity="0.6" />
                        </svg>
                      )}
                      {style === 'inline' && (
                        <svg viewBox="0 0 40 16">
                          <rect x="0" y="4" width="10" height="8" rx="2" fill="currentColor" opacity="0.4" />
                          <rect x="13" y="4" width="10" height="8" rx="2" fill="currentColor" opacity="0.6" />
                          <rect x="26" y="4" width="14" height="8" rx="2" fill="currentColor" opacity="0.6" />
                        </svg>
                      )}
                      {style === 'complex' && (
                        <svg viewBox="0 0 40 26">
                          <rect x="0" y="0" width="40" height="10" rx="2" fill="currentColor" opacity="0.4" />
                          <rect x="0" y="13" width="40" height="11" rx="2" fill="currentColor" opacity="0.6" />
                        </svg>
                      )}
                    </span>
                    <span className="layout-label">
                      {style === 'standard' ? 'Standard' : style === 'inline' ? 'Inline' : 'Complex'}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="section">
            <div className="section-title">Appearance</div>
            <div className="row">
              <div>
                <div className="row-label">Theme</div>
                <div className="row-hint">Dark · Light</div>
              </div>
              <select value={config.theme} onChange={(e) => upd({ theme: e.target.value })}>
                <option value="dark">Dark</option>
                <option value="light">Light</option>
              </select>
            </div>
            {isWidget && (
              <div className="row">
                <div>
                  <div className="row-label">Accent Color</div>
                </div>
                <select value={config.accentColor} onChange={(e) => upd({ accentColor: e.target.value })}>
                  <option value="green-blue">Green · Blue</option>
                  <option value="monochrome">Monochrome</option>
                  <option value="custom">Custom</option>
                </select>
              </div>
            )}
            {isWidget && config.accentColor === 'custom' && (
              <div className="row color-row">
                <input
                  type="color"
                  value={config.accentDownColor}
                  onChange={(e) => upd({ accentDownColor: e.target.value })}
                  title="Download"
                />
                <input
                  type="color"
                  value={config.accentUpColor}
                  onChange={(e) => upd({ accentUpColor: e.target.value })}
                  title="Upload"
                />
              </div>
            )}
            {isWidget && (
              <div className="row">
                <div>
                  <div className="row-label">Opacity</div>
                  <div className="row-hint">{Math.round(config.opacity * 100)}%</div>
                </div>
                <input
                  type="range"
                  className="slider-range"
                  min="30"
                  max="100"
                  value={Math.round(config.opacity * 100)}
                  onChange={(e) => upd({ opacity: Number(e.target.value) / 100 })}
                />
              </div>
            )}
            {isWidget && (
              <div className="row">
                <div>
                  <div className="row-label">Font Size</div>
                </div>
                <select value={config.fontSize} onChange={(e) => upd({ fontSize: Number(e.target.value) })}>
                  <option value={11}>11px</option>
                  <option value={12}>12px</option>
                  <option value={13}>13px</option>
                  <option value={14}>14px</option>
                </select>
              </div>
            )}
            {isWidget && (
              <div className="row">
                <div>
                  <div className="row-label">Border Radius</div>
                  <div className="row-hint">{config.borderRadius}px</div>
                </div>
                <input
                  type="range"
                  className="slider-range"
                  min="4"
                  max="24"
                  step="2"
                  value={config.borderRadius}
                  onChange={(e) => upd({ borderRadius: Number(e.target.value) })}
                />
              </div>
            )}
          </div>
        </div>

        {/* ── Column 2: Data & System ── */}
        <div className="col">
          <div className="section">
            <div className="section-title">Data</div>
            <div className="row">
              <div>
                <div className="row-label">CPU</div>
                <div className="row-hint">Usage bar</div>
              </div>
              <label className="toggle">
                <input type="checkbox" checked={config.showCPU} onChange={(e) => upd({ showCPU: e.target.checked })} />
                <span className="slider" />
              </label>
            </div>
            <div className="row">
              <div>
                <div className="row-label">RAM</div>
                <div className="row-hint">Memory usage</div>
              </div>
              <label className="toggle">
                <input type="checkbox" checked={config.showRAM} onChange={(e) => upd({ showRAM: e.target.checked })} />
                <span className="slider" />
              </label>
            </div>
            <div className="row">
              <div>
                <div className="row-label">Network</div>
                <div className="row-hint">Up / Down speed</div>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={config.showNetwork}
                  onChange={(e) => upd({ showNetwork: e.target.checked })}
                />
                <span className="slider" />
              </label>
            </div>
          </div>

          <div className="section">
            <div className="section-title">System</div>
            <div className="row">
              <div>
                <div className="row-label">Display Mode</div>
                <div className="row-hint">{isMac ? 'Widget / Menu bar' : 'Widget / Tray'}</div>
              </div>
              <select value={config.displayMode} onChange={(e) => upd({ displayMode: e.target.value })}>
                <option value="both">Both</option>
                <option value="widget">Widget only</option>
                {isMac && <option value="menubar">Menu bar only</option>}
              </select>
            </div>
            <div className="row">
              <div>
                <div className="row-label">Network Unit</div>
              </div>
              <select value={config.networkUnit} onChange={(e) => upd({ networkUnit: e.target.value })}>
                <option value="auto">Auto</option>
                <option value="B">B/s</option>
                <option value="K">KB/s</option>
                <option value="M">MB/s</option>
                <option value="G">GB/s</option>
              </select>
            </div>
            {config.showTrayIcon && config.displayMode !== 'widget' && (
              <div className="row">
                <div>
                  <div className="row-label">Tray Icon</div>
                  <div className="row-hint">Off: data only</div>
                </div>
                <label className="toggle">
                  <input
                    type="checkbox"
                    checked={config.trayShowIcon}
                    onChange={(e) => upd({ trayShowIcon: e.target.checked })}
                  />
                  <span className="slider" />
                </label>
              </div>
            )}
            <div className="row">
              <div>
                <div className="row-label">Refresh Interval</div>
              </div>
              <select value={config.updateInterval} onChange={(e) => upd({ updateInterval: Number(e.target.value) })}>
                <option value={500}>0.5s</option>
                <option value={1000}>1s</option>
                <option value={2000}>2s</option>
                <option value={5000}>5s</option>
              </select>
            </div>
          </div>
        </div>

        {/* ── Column 3: Behavior & Misc ── */}
        <div className="col">
          <div className="section">
            <div className="section-title">Behavior</div>
            {isWidget && (
              <div className="row">
                <div>
                  <div className="row-label">Lock Position</div>
                  <div className="row-hint">Prevent dragging</div>
                </div>
                <label className="toggle">
                  <input type="checkbox" checked={config.locked} onChange={(e) => upd({ locked: e.target.checked })} />
                  <span className="slider" />
                </label>
              </div>
            )}
            {isWidget && (
              <div className="row">
                <div>
                  <div className="row-label">Always on Top</div>
                </div>
                <label className="toggle">
                  <input
                    type="checkbox"
                    checked={config.alwaysOnTop}
                    onChange={(e) => upd({ alwaysOnTop: e.target.checked })}
                  />
                  <span className="slider" />
                </label>
              </div>
            )}
            {isWidget && (
              <div className="row">
                <div>
                  <div className="row-label">Click-Through</div>
                  <div className="row-hint">Mouse passes through</div>
                </div>
                <label className="toggle">
                  <input
                    type="checkbox"
                    checked={config.clickThrough}
                    onChange={(e) => upd({ clickThrough: e.target.checked })}
                  />
                  <span className="slider" />
                </label>
              </div>
            )}
            <div className="row">
              <div>
                <div className="row-label">Launch at Login</div>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={config.launchAtLogin}
                  onChange={(e) => upd({ launchAtLogin: e.target.checked })}
                />
                <span className="slider" />
              </label>
            </div>
            {isWidget && (
              <div className="row">
                <div>
                  <div className="row-label">Lock Icon</div>
                  <div className="row-hint">Show 🔒 indicator</div>
                </div>
                <label className="toggle">
                  <input
                    type="checkbox"
                    checked={config.showLockIcon}
                    onChange={(e) => upd({ showLockIcon: e.target.checked })}
                  />
                  <span className="slider" />
                </label>
              </div>
            )}
          </div>

          {isWidget && (
            <div className="section">
              <div className="section-title">Window</div>
              <div className="row">
                <div>
                  <div className="row-label">Position</div>
                  <div className="row-hint">Reset to default</div>
                </div>
                <button className="btn" onClick={() => window.api.resetPosition()}>
                  Reset
                </button>
              </div>
            </div>
          )}

          <div className="section">
            <div className="section-title">Shortcuts</div>
            <div className="row">
              <div>
                <div className="row-label">Toggle Widget</div>
                <div className="row-hint">⌘⇧M</div>
              </div>
            </div>
          </div>

          <div className="section">
            <div className="section-title">About</div>
            <div className="about">
              <div className="about-name">MiniStat</div>
              <div className="about-ver">v{version || '1.0.0'}</div>
              <div className="about-desc">Lightweight system monitor</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Settings
