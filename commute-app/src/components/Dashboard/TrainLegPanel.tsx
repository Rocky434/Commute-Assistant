import { useState } from 'react'
import type { TrainLeg } from '../../types/route'
import { useTrainServices } from '../../hooks/useTrainServices'
import { useStationTimetable } from '../../hooks/useStationTimetable'
import { TrainRow } from './TrainRow'
import type { StationTrain } from '../../services/api'

interface Props {
  leg: TrainLeg
}

function StationTrainRow({ train }: { train: StationTrain }) {
  const now = new Date()
  const [h, m] = train.departure.split(':').map(Number)
  const depTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m)
  const isPast = depTime < now

  return (
    <div className={`flex items-center gap-3 py-2 px-3 rounded-lg ${isPast ? 'opacity-40' : 'hover:bg-gray-50'}`}>
      <span className="text-xs font-mono font-bold text-gray-700 w-12">{train.trainNo}</span>
      <span className="text-sm font-semibold text-gray-800 w-14">{train.departure}</span>
      <span className="text-xs text-gray-500 flex-1 truncate">→ {train.destination}</span>
      {train.delayMin > 0 ? (
        <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-medium shrink-0">
          +{train.delayMin} 分
        </span>
      ) : (
        <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full shrink-0">準時</span>
      )}
    </div>
  )
}

export function TrainLegPanel({ leg }: Props) {
  const { services, loading, error, lastUpdated, refresh } = useTrainServices(
    leg.fromStationId,
    leg.toStationId,
  )
  const [showFull, setShowFull] = useState(false)
  const { trains: fullTrains, loading: fullLoading, error: fullError } = useStationTimetable(
    showFull ? leg.fromStationId : null,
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

      {/* Route services (next 2 hours) */}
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

      {/* Full station timetable toggle */}
      {isConfigured && (
        <div className="border-t border-gray-100">
          <button
            onClick={() => setShowFull((v) => !v)}
            className="w-full text-xs text-gray-400 hover:text-blue-500 py-2 text-center"
          >
            {showFull ? '▲ 收合' : `▼ ${leg.fromStationName} 完整時刻表`}
          </button>

          {showFull && (
            <div className="pb-2 max-h-64 overflow-y-auto divide-y divide-gray-50">
              {fullLoading && (
                <p className="text-sm text-gray-400 text-center py-4">載入中…</p>
              )}
              {fullError && (
                <p className="text-sm text-red-400 text-center py-4">{fullError}</p>
              )}
              {!fullLoading && !fullError && fullTrains.length === 0 && (
                <p className="text-sm text-gray-400 text-center py-4">今日無後續班次</p>
              )}
              {fullTrains.map((t) => (
                <StationTrainRow key={`${t.trainNo}-${t.departure}`} train={t} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
