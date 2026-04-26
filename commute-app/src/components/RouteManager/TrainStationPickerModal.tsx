import { useCallback, useEffect, useMemo, useState } from 'react'
import type { TrainStation } from '../../types/train'
import {
  fetchTrainCounties,
  fetchStationsByCounty,
  type TrainCounty,
} from '../../services/api'
import { Modal } from '../Modal'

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
    <Modal onClose={onClose} panelClassName="max-w-md max-h-[80vh]">
      <>
        {/* Header */}
        <div className="flex items-center gap-2 px-4 py-2 bg-ink text-paper">
          {selectedCounty && (
            <button
              onClick={goBack}
              className="font-display italic text-paper hover:text-vermillion transition-colors leading-none mr-1"
            >
              ←
            </button>
          )}
          <span className="font-display italic font-bold text-cobalt bg-paper px-2 py-0.5 leading-none text-sm">鐵</span>
          <span className="font-mono text-[11px] uppercase tracking-widest flex-1 truncate">
            {selectedCounty ?? title}
          </span>
          <button onClick={onClose} className="font-mono text-sm hover:text-vermillion transition-colors leading-none px-1">×</button>
        </div>

        {(loadingCounties || loadingStations) && (
          <div className="flex-1 flex items-center justify-center py-12">
            <span className="font-mono text-[11px] uppercase tracking-widest text-ink-dim flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-vermillion animate-pulse-dot" />
              loading…
            </span>
          </div>
        )}

        {/* Step 1 — county grid */}
        {!loadingCounties && !selectedCounty && (
          <div className="flex-1 overflow-y-auto p-4">
            {nearbyStation && (
              <button
                onClick={() => { onSelect(nearbyStation); onClose() }}
                className="w-full flex items-center gap-3 px-4 py-3 mb-4 border border-vermillion/40 bg-vermillion/5 hover:bg-vermillion/10 transition-colors group"
              >
                <span className="stamp w-9 h-9 text-vermillion text-[9px] leading-none flex-col gap-0">
                  <span>近</span>
                </span>
                <div className="text-left flex-1 min-w-0">
                  <p className="eyebrow text-vermillion mb-0.5">Nearest · 最近車站</p>
                  <p className="font-display font-semibold text-ink truncate"
                     style={{ fontVariationSettings: "'opsz' 144" }}>
                    {nearbyStation.name}
                  </p>
                </div>
                <span className="font-display italic text-vermillion text-xl">→</span>
              </button>
            )}

            <p className="eyebrow mb-2">By County · 依縣市選擇</p>
            <div className="grid grid-cols-3 gap-1.5">
              {counties.map(({ name, count }) => {
                const isNearby = name === nearbyCounty
                return (
                  <button
                    key={name}
                    onClick={() => setSelectedCounty(name)}
                    className={`flex flex-col items-center justify-center px-2 py-3 border transition-colors group ${
                      isNearby
                        ? 'border-vermillion text-vermillion bg-vermillion/5 hover:bg-vermillion hover:text-paper'
                        : 'border-rule-soft hover:border-ink hover:bg-ink hover:text-paper'
                    }`}
                  >
                    <span className="font-display font-semibold text-base leading-tight"
                          style={{ fontVariationSettings: "'opsz' 144" }}>
                      {name}
                    </span>
                    <span className="font-mono text-[9px] uppercase tracking-widest opacity-70 mt-0.5 tabular-nums">
                      {count} stns
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Step 2 — station list */}
        {!loadingStations && selectedCounty && (
          <div className="flex-1 overflow-y-auto">
            {filteredStations.length === 0 ? (
              <div className="text-center py-12">
                <p className="font-display italic text-ink-dim text-lg">此縣市沒有符合方向的車站</p>
              </div>
            ) : (
              <ul className="divide-y divide-rule-soft">
                {filteredStations.map((s) => {
                  const isNearby = s.id === nearbyStation?.id
                  return (
                    <li key={s.id}>
                      <button
                        onClick={() => { onSelect(s); onClose() }}
                        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-paper-deep transition-colors text-left group"
                      >
                        {isNearby && (
                          <span className="stamp w-7 h-7 text-vermillion text-[9px] leading-none shrink-0">近</span>
                        )}
                        <span className={`font-display flex-1 min-w-0 truncate ${
                          isNearby ? 'font-bold text-vermillion' : 'font-semibold text-ink group-hover:text-vermillion'
                        }`} style={{ fontVariationSettings: "'opsz' 144" }}>
                          {s.name}
                        </span>
                        {isNearby && (
                          <span className="font-mono text-[10px] uppercase tracking-widest text-vermillion shrink-0">
                            nearest
                          </span>
                        )}
                        <span className="font-display italic text-ink-dim group-hover:text-vermillion text-lg">→</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )}
      </>
    </Modal>
  )
}
