import { useJsApiLoader } from '@react-google-maps/api'
import { AppHeader } from './components/AppHeader'
import { RouteManagerPage } from './components/RouteManager/RouteManagerPage'
import { RouteDashboardPage } from './components/Dashboard/RouteDashboardPage'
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
      <div className="flex h-full items-center justify-center text-red-600 text-sm px-6 text-center">
        Google Maps 載入失敗。請確認 API 金鑰是否正確。
      </div>
    )
  }

  if (!isLoaded) {
    return (
      <div className="flex h-full items-center justify-center text-gray-400 text-sm">
        載入中…
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-gray-50">
      <AppHeader />
      {currentView === 'manager' ? <RouteManagerPage /> : <RouteDashboardPage />}
    </div>
  )
}
