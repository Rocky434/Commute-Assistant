import { useRouteStore } from '../../store/routeStore'
import { useWeather } from '../../hooks/useWeather'
import { WeatherPanel } from './WeatherPanel'
import { YouBikeLegPanel } from './YouBikeLegPanel'
import { TrainLegPanel } from './TrainLegPanel'
import type { YouBikeLeg, TrainLeg } from '../../types/route'

export function RouteDashboardPage() {
  const routes = useRouteStore((s) => s.routes)
  const activeRouteId = useRouteStore((s) => s.activeRouteId)

  const route = routes.find((r) => r.id === activeRouteId) ?? null

  const { weather } = useWeather(route?.weatherLat ?? null, route?.weatherLng ?? null)

  if (!route) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-400">
        <p>選擇一條路線來查看即時資訊</p>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 max-w-2xl mx-auto w-full">
      <div className="flex flex-col gap-4">
        {weather && <WeatherPanel weather={weather} />}

        {route.legs.map((leg) =>
          leg.kind === 'youbike' ? (
            <YouBikeLegPanel key={leg.id} leg={leg as YouBikeLeg} />
          ) : (
            <TrainLegPanel key={leg.id} leg={leg as TrainLeg} />
          ),
        )}

        {route.legs.length === 0 && (
          <p className="text-center text-gray-400 text-sm py-8">
            此路線尚未設定路段，請回到路線管理新增。
          </p>
        )}
      </div>
    </div>
  )
}
