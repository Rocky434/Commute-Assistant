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

  // Fetch counties on mount
  useEffect(() => {
    fetchTrainCounties()
      .then(setCounties)
      .catch(() => {})
      .finally(() => setLoadingCounties(false))
  }, [])

  // Fetch stations when county selected
  useEffect(() => {
    if (!selectedCounty) { setStations([]); return }
    setLoadingStations(true)
    fetchStationsByCounty(selectedCounty)
      .then(setStations)
      .catch(() => setStations([]))
      .finally(() => setLoadingStations(false))
  }, [selectedCounty])

  // Filter stations by direction constraint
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md flex flex-col overflow-hidden max-h-[80vh]">
        {/* Header */}
        <div className="flex items-center gap-2 px-4 py-3 border-b">
          {selectedCounty && (
            <button onClick={goBack} className="text-gray-400 hover:text-gray-700 text-sm mr-1">←</button>
          )}
          <span className="font-semibold text-gray-800 flex-1">
            {selectedCounty ?? title}
          </span>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 text-xl leading-none">×</button>
        </div>

        {/* Loading */}
        {(loadingCounties || loadingStations) && (
          <div className="flex-1 flex items-center justify-center py-12 text-gray-400 text-sm">
            載入中…
          </div>
        )}

        {/* Step 1: County grid */}
        {!loadingCounties && !selectedCounty && (
          <div className="flex-1 overflow-y-auto p-4">
            {/* Nearby shortcut */}
            {nearbyStation && (
              <button
                onClick={() => { onSelect(nearbyStation); onClose() }}
                className="w-full flex items-center gap-3 px-4 py-3 mb-4 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 transition-colors"
              >
                <span className="text-lg">📍</span>
                <div className="text-left flex-1 min-w-0">
                  <p className="text-sm font-medium text-blue-800 truncate">{nearbyStation.name}</p>
                  <p className="text-xs text-blue-500">最近的車站</p>
                </div>
                <span className="text-blue-400 text-sm">→</span>
              </button>
            )}

            <div className="grid grid-cols-3 gap-2">
              {counties.map(({ name, count }) => (
                <button
                  key={name}
                  onClick={() => setSelectedCounty(name)}
                  className={`flex flex-col items-center justify-center px-2 py-3 rounded-lg border transition-colors ${
                    name === nearbyCounty
                      ? 'border-blue-300 bg-blue-50 hover:bg-blue-100'
                      : 'border-gray-200 bg-white hover:bg-gray-50 hover:border-gray-300'
                  }`}
                >
                  <span className="text-sm font-medium text-gray-800">{name}</span>
                  <span className="text-xs text-gray-400 mt-0.5">{count} 站</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Station list */}
        {!loadingStations && selectedCounty && (
          <div className="flex-1 overflow-y-auto">
            {filteredStations.length === 0 ? (
              <p className="text-center text-gray-400 text-sm py-8">此縣市沒有符合方向的車站</p>
            ) : (
              <div className="divide-y">
                {filteredStations.map((s) => {
                  const isNearby = s.id === nearbyStation?.id
                  return (
                    <button
                      key={s.id}
                      onClick={() => { onSelect(s); onClose() }}
                      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors text-left"
                    >
                      {isNearby && <span className="text-sm shrink-0">📍</span>}
                      <span className={`text-sm flex-1 ${isNearby ? 'font-medium text-blue-700' : 'text-gray-800'}`}>
                        {s.name}
                      </span>
                      {isNearby && <span className="text-xs text-blue-400">最近</span>}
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
