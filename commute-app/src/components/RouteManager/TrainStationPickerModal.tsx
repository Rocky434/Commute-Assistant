import { useCallback, useEffect, useMemo, useState } from 'react'
import type { TrainStation } from '../../types/train'
import {
  fetchTrainCounties,
  fetchStationsByCounty,
  type TrainCounty,
} from '../../services/api'

type Direction = 'northbound' | 'southbound'

interface Props {
  title: string
  fromStationId?: string | null
  direction?: Direction
  nearbyStation: TrainStation | null
  onSelect: (station: TrainStation) => void
  onClose: () => void
}

export function TrainStationPickerModal({
  title, fromStationId, direction, nearbyStation, onSelect, onClose,
}: Props) {
  const [counties, setCounties] = useState<TrainCounty[]>([])
  const [loadingCounties, setLoadingCounties] = useState(true)
  const [selectedCounty, setSelectedCounty] = useState<string | null>(null)
  const [stations, setStations] = useState<TrainStation[]>([])
  const [loadingStations, setLoadingStations] = useState(false)

  useEffect(() => {
    fetchTrainCounties()
      .then(setCounties)
      .catch(() => {})
      .finally(() => setLoadingCounties(false))
  }, [])

  useEffect(() => {
    if (!selectedCounty) { setStations([]); return }
    setLoadingStations(true)
    fetchStationsByCounty(selectedCounty)
      .then(setStations)
      .catch(() => setStations([]))
      .finally(() => setLoadingStations(false))
  }, [selectedCounty])

  const filteredStations = useMemo(() => {
    if (!fromStationId || !direction) return stations
    const fromNum = parseInt(fromStationId, 10)
    return stations.filter((s) => {
      const toNum = parseInt(s.id, 10)
      if (isNaN(fromNum) || isNaN(toNum)) return true
      return direction === 'northbound' ? toNum < fromNum : toNum > fromNum
    })
  }, [stations, fromStationId, direction])

  const nearbyCounty = nearbyStation?.county ?? null

  const goBack = useCallback(() => {
    setSelectedCounty(null)
    setStations([])
  }, [])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="bg-surface-800 border border-surface-600 rounded-xl shadow-2xl w-full max-w-md flex flex-col overflow-hidden max-h-[80vh]">
        {/* Header */}
        <div className="flex items-center gap-2 px-4 py-3 border-b border-surface-600">
          {selectedCounty && (
            <button onClick={goBack} className="text-gray-500 hover:text-accent-cyan text-sm mr-1 transition-colors">←</button>
          )}
          <span className="font-semibold text-gray-200 flex-1">
            {selectedCounty ?? title}
          </span>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-300 text-xl leading-none transition-colors">×</button>
        </div>

        {/* Loading */}
        {(loadingCounties || loadingStations) && (
          <div className="flex-1 flex items-center justify-center py-12 text-gray-500 text-sm">
            載入中…
          </div>
        )}

        {/* Step 1: County grid */}
        {!loadingCounties && !selectedCounty && (
          <div className="flex-1 overflow-y-auto p-4">
            {nearbyStation && (
              <button
                onClick={() => { onSelect(nearbyStation); onClose() }}
                className="w-full flex items-center gap-3 px-4 py-3 mb-4 rounded-lg border border-accent-cyan/30 bg-accent-cyan/5 hover:bg-accent-cyan/10 transition-colors"
              >
                <span className="text-lg">📍</span>
                <div className="text-left flex-1 min-w-0">
                  <p className="text-sm font-medium text-accent-cyan truncate">{nearbyStation.name}</p>
                  <p className="text-xs text-gray-500">最近的車站</p>
                </div>
                <span className="text-accent-cyan/60 text-sm">→</span>
              </button>
            )}

            <div className="grid grid-cols-3 gap-2">
              {counties.map(({ name, count }) => (
                <button
                  key={name}
                  onClick={() => setSelectedCounty(name)}
                  className={`flex flex-col items-center justify-center px-2 py-3 rounded-lg border transition-colors ${
                    name === nearbyCounty
                      ? 'border-accent-cyan/40 bg-accent-cyan/5 hover:bg-accent-cyan/10'
                      : 'border-surface-600 bg-surface-700 hover:bg-surface-600 hover:border-gray-500'
                  }`}
                >
                  <span className="text-sm font-medium text-gray-200">{name}</span>
                  <span className="text-xs text-gray-500 mt-0.5">{count} 站</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Station list */}
        {!loadingStations && selectedCounty && (
          <div className="flex-1 overflow-y-auto">
            {filteredStations.length === 0 ? (
              <p className="text-center text-gray-500 text-sm py-8">此縣市沒有符合方向的車站</p>
            ) : (
              <div className="divide-y divide-surface-600">
                {filteredStations.map((s) => {
                  const isNearby = s.id === nearbyStation?.id
                  return (
                    <button
                      key={s.id}
                      onClick={() => { onSelect(s); onClose() }}
                      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-surface-700 transition-colors text-left"
                    >
                      {isNearby && <span className="text-sm shrink-0">📍</span>}
                      <span className={`text-sm flex-1 ${isNearby ? 'font-medium text-accent-cyan' : 'text-gray-200'}`}>
                        {s.name}
                      </span>
                      {isNearby && <span className="text-xs text-accent-cyan/60">最近</span>}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
