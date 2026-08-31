import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Capacitor } from '@capacitor/core'
import { StatusBar, Style } from '@capacitor/status-bar'
import 'leaflet/dist/leaflet.css'
import './index.css'
import App from './App'

if (Capacitor.isNativePlatform()) {
  document.documentElement.classList.add('capacitor-native')
  StatusBar.setStyle({ style: Style.Light }).catch(() => {})
  StatusBar.setBackgroundColor({ color: '#f1e8d0' }).catch(() => {})
  StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {})
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
