import type { YouBikeLeg } from '../../types/route'
import { useYoubikeStations } from '../../hooks/useYoubikeStations'
import type { YoubikeStation } from '../../types/youbike'
import { getAvailabilityTier } from '../../types/youbike'

const TIER_COLOR = { green: 'bg-green-100 text-green-700', yellow: 'bg-yellow-100 text-yellow-700', red: 'bg-red-100 text-red-700' }
const TIER_LABEL = { green: '充足', yellow: '有限', red: '無' }

interface Props {
  leg: YouBikeLeg
}

export function YouBikeLegPanel({ leg }: Props) {
  const isConfigured = leg.stationLat !== null && leg.stationLng !== null

  const { stations, loading, lastUpdated, refresh } = useYoubikeStations({
    lat: leg.stationLat ?? undefined,
    lng: leg.stationLng ?? undefined,
    enabled: isConfigured,
  })

  const stationData: YoubikeStation | undefined = stations.find((s) => s.id === leg.stationId)
    ?? (stations.length > 0 ? stations[0] : undefined)

  const count = stationData
    ? leg.legMode === 'rent' ? stationData.bikes : stationData.slots
    : null
  const tier = count !== null ? getAvailabilityTier(count) : null

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 bg-green-50 border-b border-green-100">
        <span className="text-green-600">🚲</span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-800 truncate">
            {leg.stationName ?? '未設定站點'}
          </p>
          <p className="text-xs text-gray-500">{leg.legMode === 'rent' ? '借車' : '還車'}</p>
        </div>
        {lastUpdated && (
          <button onClick={refresh} className="text-xs text-gray-400 hover:text-green-600" title="重新整理">↻</button>
        )}
      </div>

      {!isConfigured && (
        <p className="text-sm text-gray-400 text-center py-6">請在路線設定中選擇站點</p>
      )}

      {isConfigured && (
        <div className="flex items-center gap-4 px-4 py-3">
          {loading && !stationData && <p className="text-sm text-gray-400">載入中…</p>}
          {stationData && (
            <>
              <div className="text-center">
                <p className="text-xs text-gray-500 mb-0.5">可借</p>
                <p className={`text-2xl font-bold ${getAvailabilityTier(stationData.bikes) === 'red' ? 'text-red-500' : 'text-green-600'}`}>
                  {stationData.bikes}
                </p>
              </div>
              <div className="text-center">
                <p className="text-xs text-gray-500 mb-0.5">可還</p>
                <p className={`text-2xl font-bold ${getAvailabilityTier(stationData.slots) === 'red' ? 'text-red-500' : 'text-blue-600'}`}>
                  {stationData.slots}
                </p>
              </div>
              {tier && (
                <span className={`ml-auto text-xs px-2 py-1 rounded-full font-medium ${TIER_COLOR[tier]}`}>
                  {leg.legMode === 'rent' ? '可借：' : '可還：'}{TIER_LABEL[tier]}
                </span>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
