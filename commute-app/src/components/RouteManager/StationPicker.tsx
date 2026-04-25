import { useCallback, useMemo, useRef, useState } from 'react'
import { GoogleMap, InfoWindow } from '@react-google-maps/api'
import type { YoubikeStation } from '../../types/youbike'
import { useYoubikeStations } from '../../hooks/useYoubikeStations'
import { useYoubikeMarkers } from '../Map/useYoubikeMarkers'
import { haversineDistance } from '../Map/markerUtils'

const DEFAULT_CENTER = { lat: 25.0478, lng: 121.517 }
const MAP_OPTIONS: google.maps.MapOptions = {
  disableDefaultUI: true,
  zoomControl: true,
  clickableIcons: false,
}

interface Bounds { north: number; south: number; east: number; west: number }

interface Props {
  legMode: 'rent' | 'return'
  userLocation?: { lat: number; lng: number } | null
  onSelect: (station: YoubikeStation) => void
  onClose: () => void
}

export function StationPicker({ legMode, userLocation, onSelect, onClose }: Props) {
  const [tab, setTab] = useState<'map' | 'list'>('map')
  const [map, setMap] = useState<google.maps.Map | null>(null)
  const [selectedStation, setSelectedStation] = useState<YoubikeStation | null>(null)
  const [infoPos, setInfoPos] = useState<google.maps.LatLngLiteral | null>(null)
  const [query, setQuery] = useState('')
  const [bounds, setBounds] = useState<Bounds | null>(null)

  const { stations: allStations } = useYoubikeStations({})

  // Use user location as initial center if available
  const initialCenter = useRef(userLocation ?? DEFAULT_CENTER)

  const handleIdle = useCallback(() => {
    if (!map) return
    const b = map.getBounds()
    if (!b) return
    const ne = b.getNorthEast()
    const sw = b.getSouthWest()
    setBounds({ north: ne.lat(), south: sw.lat(), east: ne.lng(), west: sw.lng() })
  }, [map])

  // For map tab: only show stations in viewport
  const visibleStations = useMemo(() => {
    if (!bounds) return allStations
    return allStations.filter(
      (s) => s.lat <= bounds.north && s.lat >= bounds.south && s.lng <= bounds.east && s.lng >= bounds.west,
    )
  }, [allStations, bounds])

  const handleMarkerClick = useCallback((station: YoubikeStation) => {
    setSelectedStation(station)
    setInfoPos({ lat: station.lat, lng: station.lng })
  }, [])

  useYoubikeMarkers({
    map: tab === 'map' ? map : null,
    stations: visibleStations,
    mode: legMode,
    onMarkerClick: handleMarkerClick,
  })

  // For list tab: filter by search query, sort by distance to user
  const listStations = useMemo(() => {
    const loc = userLocation ?? null
    const base = query.trim()
      ? allStations.filter((s) => s.name.toLowerCase().includes(query.toLowerCase()))
      : allStations.slice().sort((a, b) =>
          loc ? haversineDistance(loc, a) - haversineDistance(loc, b) : 0,
        )
    return base.slice(0, 60)
  }, [allStations, query, userLocation])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="bg-surface-800 border border-surface-600 rounded-xl shadow-2xl w-full max-w-2xl h-[80vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-surface-600">
          <span className="font-semibold text-gray-200">選擇 YouBike 站點</span>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-300 text-xl leading-none transition-colors">×</button>
        </div>

        <div className="flex border-b border-surface-600 text-sm font-medium">
          {(['map', 'list'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-6 py-2 transition-colors ${tab === t ? 'border-b-2 border-accent-green text-accent-green' : 'text-gray-500 hover:text-gray-300'}`}
            >
              {t === 'map' ? '地圖' : '列表'}
            </button>
          ))}
        </div>

        {tab === 'map' && (
          <div className="flex-1 relative">
            <GoogleMap
              mapContainerClassName="h-full w-full"
              center={initialCenter.current}
              zoom={16}
              options={MAP_OPTIONS}
              onLoad={setMap}
              onUnmount={() => setMap(null)}
              onIdle={handleIdle}
            >
              {selectedStation && infoPos && (
                <InfoWindow position={infoPos} onCloseClick={() => setSelectedStation(null)}>
                  <div className="text-sm">
                    <p className="font-semibold mb-1">{selectedStation.name}</p>
                    <p>🚲 {selectedStation.bikes} 可借　🅿️ {selectedStation.slots} 可還</p>
                    <button
                      onClick={() => { onSelect(selectedStation); onClose() }}
                      className="mt-2 w-full bg-accent-green text-surface-900 font-medium rounded px-3 py-1 text-xs"
                    >
                      選擇此站
                    </button>
                  </div>
                </InfoWindow>
              )}
            </GoogleMap>
          </div>
        )}

        {tab === 'list' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="px-4 py-2 border-b border-surface-600">
              <input
                type="text"
                placeholder="搜尋站點名稱..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full bg-surface-700 border border-surface-600 rounded px-3 py-1.5 text-sm text-gray-200 placeholder-gray-500 outline-none focus:ring-1 focus:ring-accent-green focus:border-accent-green transition-colors"
              />
            </div>
            <ul className="flex-1 overflow-y-auto divide-y divide-surface-600">
              {listStations.map((s) => {
                const dist = userLocation ? Math.round(haversineDistance(userLocation, s)) : null
                return (
                  <li key={s.id}>
                    <button
                      onClick={() => { onSelect(s); onClose() }}
                      className="w-full text-left px-4 py-3 hover:bg-surface-700 flex justify-between items-center transition-colors"
                    >
                      <div>
                        <p className="text-sm font-medium text-gray-200">{s.name}</p>
                        <p className="text-xs text-gray-500 mt-0.5">🚲 {s.bikes} 可借　🅿️ {s.slots} 可還</p>
                      </div>
                      {dist !== null && (
                        <span className="text-xs text-gray-600 ml-2 shrink-0">
                          {dist >= 1000 ? `${(dist / 1000).toFixed(1)} km` : `${dist} m`}
                        </span>
                      )}
                    </button>
                  </li>
                )
              })}
              {listStations.length === 0 && (
                <li className="px-4 py-8 text-center text-gray-500 text-sm">找不到符合的站點</li>
              )}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
