import { useState } from 'react'
import { useRouteStore } from '../store/routeStore'
import { useGeolocation } from '../hooks/useGeolocation'
import { useWeather } from '../hooks/useWeather'
import { WeatherPanel } from './Dashboard/WeatherPanel'
import { RouteSummaryCard } from './RouteSummaryCard'

export function HomePage() {
  const routes = useRouteStore((s) => s.routes)
  const addRoute = useRouteStore((s) => s.addRoute)
  const setEditingRoute = useRouteStore((s) => s.setEditingRoute)
  const setCurrentView = useRouteStore((s) => s.setCurrentView)
  const [newName, setNewName] = useState('')

  const { location } = useGeolocation()

  // Weather: use first route's coords, or user location
  const firstRouteWithCoords = routes.find((r) => r.weatherLat !== null)
  const weatherLat = firstRouteWithCoords?.weatherLat ?? location?.lat ?? null
  const weatherLng = firstRouteWithCoords?.weatherLng ?? location?.lng ?? null
  const { weather } = useWeather(weatherLat, weatherLng)

  function handleAdd() {
    const name = newName.trim() || `路線 ${routes.length + 1}`
    addRoute(name)
    setNewName('')
    setTimeout(() => {
      const store = useRouteStore.getState()
      const added = store.routes[store.routes.length - 1]
      if (added) {
        setEditingRoute(added.id)
        setCurrentView('edit')
      }
    }, 0)
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 max-w-2xl mx-auto w-full">
      <div className="flex flex-col gap-4">
        {/* Weather */}
        {weather && <WeatherPanel weather={weather} />}

        {/* Routes */}
        {routes.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <p className="text-4xl mb-3">🗺️</p>
            <p className="text-sm text-gray-400">尚未設定任何路線</p>
            <p className="text-xs mt-1 text-gray-600">點擊下方新增你的第一條通勤路線</p>
          </div>
        )}

        {routes.map((r) => (
          <RouteSummaryCard key={r.id} route={r} />
        ))}

        {/* Add route */}
        <div className="flex gap-2 mt-2">
          <input
            type="text"
            placeholder="路線名稱（例如：上班路線）"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            className="flex-1 bg-surface-700 border border-surface-600 rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-500 outline-none focus:ring-1 focus:ring-accent-cyan focus:border-accent-cyan transition-colors"
          />
          <button
            onClick={handleAdd}
            className="bg-accent-cyan text-surface-900 font-semibold rounded-lg px-4 py-2 text-sm hover:brightness-110 shrink-0 transition-all"
          >
            新增路線
          </button>
        </div>
      </div>
    </div>
  )
}
