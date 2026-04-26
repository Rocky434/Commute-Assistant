import { useJsApiLoader } from '@react-google-maps/api'
import { AppHeader } from './components/AppHeader'
import { HomePage } from './components/HomePage'
import { RouteEditPage } from './components/RouteEditPage'
import { useRouteStore } from './store/routeStore'

const MAPS_LIBRARIES: ('places')[] = []

export default function App() {
  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '',
    libraries: MAPS_LIBRARIES,
  })

  const currentView = useRouteStore((s) => s.currentView)

  if (loadError) {
    return (
      <div className="flex h-full items-center justify-center bg-paper px-8">
        <div className="text-center max-w-sm">
          <p className="eyebrow text-vermillion mb-2">Error · 03</p>
          <div className="rule-hard mb-3" />
          <p className="font-display text-2xl text-ink leading-snug">
            地圖服務未能裝載
          </p>
          <p className="mt-2 text-sm text-ink-soft">
            請確認 Google Maps API 金鑰設定是否正確。
          </p>
        </div>
      </div>
    )
  }

  if (!isLoaded) {
    return (
      <div className="flex h-full items-center justify-center bg-paper">
        <div className="flex items-baseline gap-3">
          <span className="eyebrow">Loading</span>
          <span className="font-display italic text-2xl text-ink">準備中…</span>
          <span className="w-2 h-2 rounded-full bg-vermillion animate-pulse-dot" />
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-paper">
      <AppHeader />
      {currentView === 'home' ? <HomePage /> : <RouteEditPage />}
    </div>
  )
}
