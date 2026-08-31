import type { TrainLeg } from '../../types/route'
import { useTrainServices } from '../../hooks/useTrainServices'
import { TrainRow } from './TrainRow'

interface Props {
  leg: TrainLeg
}

export function TrainLegPanel({ leg }: Props) {
  const { services, loading, error, lastUpdated, refresh } = useTrainServices(
    leg.fromStationId,
    leg.toStationId,
  )

  const isConfigured = leg.fromStationId && leg.toStationId

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 bg-blue-50 border-b border-blue-100">
        <span className="text-blue-600">🚆</span>
        <div className="flex-1 min-w-0">
          {isConfigured ? (
            <p className="text-sm font-semibold text-gray-800 truncate">
              {leg.fromStationName} → {leg.toStationName}
            </p>
          ) : (
            <p className="text-sm text-gray-400">未設定站點</p>
          )}
        </div>
        {lastUpdated && (
          <button onClick={refresh} className="text-xs text-gray-400 hover:text-blue-500" title="重新整理">↻</button>
        )}
      </div>

      {/* Body */}
      <div className="divide-y">
        {!isConfigured && (
          <p className="text-sm text-gray-400 text-center py-6">請在路線設定中選擇出發站與抵達站</p>
        )}
        {isConfigured && loading && services.length === 0 && (
          <p className="text-sm text-gray-400 text-center py-6">載入中…</p>
        )}
        {isConfigured && error && (
          <p className="text-sm text-red-400 text-center py-6">{error}</p>
        )}
        {isConfigured && !loading && services.length === 0 && !error && (
          <p className="text-sm text-gray-400 text-center py-6">2 小時內無班次</p>
        )}
        {services.map((s) => (
          <TrainRow key={`${s.trainNo}-${s.departure}`} service={s} />
        ))}
      </div>
    </div>
  )
}
