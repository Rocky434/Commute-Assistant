import type { TrainLeg } from '../types/route'
import { useTrainServices } from '../hooks/useTrainServices'

interface Props {
  leg: TrainLeg
}

export function TrainLegSummary({ leg }: Props) {
  const { services, loading } = useTrainServices(leg.fromStationId, leg.toStationId)

  if (!leg.fromStationId || !leg.toStationId) {
    return (
      <div className="px-4 py-2.5 text-xs text-gray-600">🚆 未設定站點</div>
    )
  }

  const next2 = services.slice(0, 2)

  return (
    <div className="px-4 py-2.5">
      <div className="flex items-center gap-2 mb-1">
        <span className="text-accent-cyan shrink-0">🚆</span>
        <span className="text-sm text-gray-300 truncate">
          {leg.fromStationName} → {leg.toStationName}
        </span>
      </div>
      {loading && next2.length === 0 && (
        <p className="text-xs text-gray-600 pl-6">載入中…</p>
      )}
      {!loading && next2.length === 0 && (
        <p className="text-xs text-gray-500 pl-6">2 小時內無班次</p>
      )}
      {next2.length > 0 && (
        <div className="flex gap-4 pl-6">
          {next2.map((s) => (
            <div key={`${s.trainNo}-${s.departure}`} className="flex items-center gap-1.5 text-xs">
              <span className="font-mono font-bold text-accent-cyan">{s.trainNo}</span>
              <span className="text-gray-200">{s.departure}</span>
              <span className="text-gray-600">→</span>
              <span className="text-gray-400">{s.arrival}</span>
              {s.delayMin > 0 && (
                <span className="text-accent-red font-medium">+{s.delayMin}分</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
