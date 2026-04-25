import type { YouBikeLeg } from '../types/route'
import { useYoubikeStations } from '../hooks/useYoubikeStations'

interface Props {
  leg: YouBikeLeg
}

export function YouBikeLegSummary({ leg }: Props) {
  const { stations } = useYoubikeStations({
    lat: leg.stationLat ?? undefined,
    lng: leg.stationLng ?? undefined,
    enabled: leg.stationLat !== null,
  })

  const station = stations.find((s) => s.id === leg.stationId) ?? stations[0]

  if (!leg.stationName) {
    return (
      <div className="px-4 py-2.5 text-xs text-gray-600">🚲 未設定站點</div>
    )
  }

  return (
    <div className="flex items-center gap-3 px-4 py-2.5">
      <span className="text-accent-green shrink-0">🚲</span>
      <span className="text-sm text-gray-300 flex-1 truncate">
        {leg.stationName}
        <span className="text-xs text-gray-500 ml-1">({leg.legMode === 'rent' ? '借車' : '還車'})</span>
      </span>
      {station ? (
        <div className="flex gap-3 text-xs shrink-0">
          <span className={station.bikes === 0 ? 'text-accent-red font-medium' : 'text-gray-400'}>
            可借 <span className="font-mono font-bold text-gray-200">{station.bikes}</span>
          </span>
          <span className={station.slots === 0 ? 'text-accent-red font-medium' : 'text-gray-400'}>
            可還 <span className="font-mono font-bold text-gray-200">{station.slots}</span>
          </span>
        </div>
      ) : (
        <span className="text-xs text-gray-600">載入中…</span>
      )}
    </div>
  )
}
