import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { GoogleMap, InfoWindow } from '@react-google-maps/api'
import type { YoubikeStation } from '../../types/youbike'
import { useYoubikeStations } from '../../hooks/useYoubikeStations'
import { useGeolocation } from '../../hooks/useGeolocation'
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
  onSelect: (station: YoubikeStation) => void
  onClose: () => void
}

export function StationPicker({ legMode, onSelect, onClose }: Props) {
  const [tab, setTab] = useState<'map' | 'list'>('map')
  const [map, setMap] = useState<google.maps.Map | null>(null)
  const [selectedStation, setSelectedStation] = useState<YoubikeStation | null>(null)
  const [infoPos, setInfoPos] = useState<google.maps.LatLngLiteral | null>(null)
  const [query, setQuery] = useState('')
  const [bounds, setBounds] = useState<Bounds | null>(null)

  const { location } = useGeolocation()
  const { stations: allStations } = useYoubikeStations({})

  // Pan to user location once
  const hasCenteredRef = useRef(false)
  useEffect(() => {
    if (map && location && !hasCenteredRef.current) {
      map.panTo(location)
      hasCenteredRef.current = true
    }
  }, [map, location])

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

  // For list tab: filter by search query, sort by distance
  const listStations = useMemo(() => {
    const base = query.trim()
      ? allStations.filter((s) => s.name.toLowerCase().includes(query.toLowerCase()))
      : allStations.slice().sort((a, b) =>
          location ? haversineDistance(location, a) - haversineDistance(location, b) : 0,
        )
    return base.slice(0, 60)
  }, [allStations, query, location])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl h-[80vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <span className="font-semibold text-gray-800">選擇 YouBike 站點</span>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800 text-xl leading-none">×</button>
        </div>

        <div className="flex border-b text-sm font-medium">
          {(['map', 'list'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-6 py-2 ${tab === t ? 'border-b-2 border-green-500 text-green-600' : 'text-gray-500'}`}
            >
              {t === 'map' ? '地圖' : '列表'}
            </button>
          ))}
        </div>

        {tab === 'map' && (
          <div className="flex-1 relative">
            <GoogleMap
              mapContainerClassName="h-full w-full"
              center={DEFAULT_CENTER}
              zoom={15}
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
                      className="mt-2 w-full bg-green-500 text-white rounded px-3 py-1 text-xs"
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
            <div className="px-4 py-2 border-b">
              <input
                type="text"
                placeholder="搜尋站點名稱..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full border rounded px-3 py-1.5 text-sm outline-none focus:ring-1 focus:ring-green-400"
              />
            </div>
            <ul className="flex-1 overflow-y-auto divide-y">
              {listStations.map((s) => {
                const dist = location ? Math.round(haversineDistance(location, s)) : null
                return (
                  <li key={s.id}>
                    <button
                      onClick={() => { onSelect(s); onClose() }}
                      className="w-full text-left px-4 py-3 hover:bg-gray-50 flex justify-between items-center"
                    >
                      <div>
                        <p className="text-sm font-medium text-gray-800">{s.name}</p>
                        <p className="text-xs text-gray-500 mt-0.5">🚲 {s.bikes} 可借　🅿️ {s.slots} 可還</p>
                      </div>
                      {dist !== null && (
                        <span className="text-xs text-gray-400 ml-2 shrink-0">
                          {dist >= 1000 ? `${(dist / 1000).toFixed(1)} km` : `${dist} m`}
                        </span>
                      )}
                    </button>
                  </li>
                )
              })}
              {listStations.length === 0 && (
                <li className="px-4 py-8 text-center text-gray-400 text-sm">找不到符合的站點</li>
              )}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
