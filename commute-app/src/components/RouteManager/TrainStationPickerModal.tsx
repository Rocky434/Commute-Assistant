import { useMemo, useState } from 'react'
import type { TrainStation } from '../../types/train'
import { useTrainStations } from '../../hooks/useTrainStations'

// County display order (north → south, west → east coast)
const COUNTY_ORDER = [
  '常用',
  '基隆市', '臺北市', '台北市', '新北市', '桃園市',
  '新竹市', '新竹縣', '苗栗縣', '臺中市', '台中市',
  '彰化縣', '南投縣', '雲林縣', '嘉義市', '嘉義縣',
  '臺南市', '台南市', '高雄市', '屏東縣',
  '宜蘭縣', '花蓮縣', '臺東縣', '台東縣',
]

type Direction = 'northbound' | 'southbound'

interface Props {
  title: string
  /** If set, only show stations that are valid destinations given direction */
  fromStationId?: string | null
  direction?: Direction
  nearbyStation: TrainStation | null
  onSelect: (station: TrainStation) => void
  onClose: () => void
}

export function TrainStationPickerModal({
  title, fromStationId, direction, nearbyStation, onSelect, onClose,
}: Props) {
  const allStations = useTrainStations()
  const [selectedCounty, setSelectedCounty] = useState<string>('常用')

  // Build county list from available stations
  const counties = useMemo(() => {
    const seen = new Set<string>()
    const ordered: string[] = ['常用']
    for (const county of COUNTY_ORDER) {
      if (county === '常用') continue
      if (allStations.some((s) => s.county === county)) {
        seen.add(county)
        ordered.push(county)
      }
    }
    // Add any counties not in our predefined order
    for (const s of allStations) {
      if (s.county && !seen.has(s.county) && s.county !== '常用') {
        seen.add(s.county)
        ordered.push(s.county)
      }
    }
    return ordered
  }, [allStations])

  // Filter stations by direction constraint
  const directionFiltered = useMemo(() => {
    if (!fromStationId || !direction) return allStations
    const fromNum = parseInt(fromStationId, 10)
    return allStations.filter((s) => {
      const toNum = parseInt(s.id, 10)
      if (isNaN(fromNum) || isNaN(toNum)) return true
      return direction === 'northbound' ? toNum < fromNum : toNum > fromNum
    })
  }, [allStations, fromStationId, direction])

  // Stations shown for the selected county tab
  const displayStations = useMemo(() => {
    if (selectedCounty === '常用') {
      // Nearby station + first few in each county
      const nearby = nearbyStation ? directionFiltered.filter((s) => s.id === nearbyStation.id) : []
      const rest = directionFiltered.filter((s) => s.id !== nearbyStation?.id).slice(0, 20)
      return [...nearby, ...rest]
    }
    return directionFiltered.filter((s) => s.county === selectedCounty)
  }, [directionFiltered, selectedCounty, nearbyStation])

  const loading = allStations.length === 0

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg flex flex-col overflow-hidden max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <span className="font-semibold text-gray-800">{title}</span>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800 text-xl leading-none">×</button>
        </div>

        {loading && (
          <div className="flex-1 flex items-center justify-center py-12 text-gray-400 text-sm">
            載入車站資料中…
          </div>
        )}

        {!loading && (
          <>
            {/* County tab row */}
            <div className="border-b overflow-x-auto">
              <div className="flex gap-1 px-3 py-2 min-w-max">
                {counties.map((c) => (
                  <button
                    key={c}
                    onClick={() => setSelectedCounty(c)}
                    className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                      selectedCounty === c
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* Station buttons grid */}
            <div className="flex-1 overflow-y-auto p-4">
              {displayStations.length === 0 ? (
                <p className="text-center text-gray-400 text-sm py-8">此縣市沒有符合方向的車站</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {displayStations.map((s) => {
                    const isNearby = s.id === nearbyStation?.id
                    return (
                      <button
                        key={s.id}
                        onClick={() => { onSelect(s); onClose() }}
                        className={`px-3 py-1.5 rounded border text-sm transition-colors ${
                          isNearby
                            ? 'border-blue-400 bg-blue-50 text-blue-700 font-medium'
                            : 'border-gray-300 bg-white text-gray-700 hover:border-blue-300 hover:bg-blue-50'
                        }`}
                      >
                        {isNearby && <span className="text-xs mr-1">📍</span>}
                        {s.name}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
