import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import Settings from './settings'
import '@renderer/assets/global.scss'

const hash = window.location.hash.replace('#', '')
const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement)

if (hash === 'settings') {
  root.render(<Settings />)
} else {
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  )
}
