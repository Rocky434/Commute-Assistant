import { useCallback, useMemo, useRef, useState } from 'react'
import { GoogleMap, InfoWindow } from '@react-google-maps/api'
import type { YoubikeStation } from '../../types/youbike'
import { useYoubikeStations } from '../../hooks/useYoubikeStations'
import { useYoubikeMarkers } from '../Map/useYoubikeMarkers'
import { haversineDistance } from '../Map/markerUtils'
import { Modal } from '../Modal'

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
  const initialCenter = useRef(userLocation ?? DEFAULT_CENTER)

  const handleIdle = useCallback(() => {
    if (!map) return
    const b = map.getBounds()
    if (!b) return
    const ne = b.getNorthEast()
    const sw = b.getSouthWest()
    setBounds({ north: ne.lat(), south: sw.lat(), east: ne.lng(), west: sw.lng() })
  }, [map])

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
    <Modal onClose={onClose} panelClassName="max-w-2xl h-[80vh]">
      <>
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2 bg-ink text-paper">
          <div className="flex items-baseline gap-2">
            <span className="font-display italic font-bold text-pine bg-paper px-2 py-0.5 leading-none">
              {legMode === 'rent' ? '借' : '還'}
            </span>
            <span className="font-mono text-[11px] uppercase tracking-widest">
              選擇 YouBike 站點
            </span>
          </div>
          <button onClick={onClose} className="font-mono text-sm hover:text-vermillion transition-colors leading-none px-1">×</button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-rule bg-paper-deep">
          {(['map', 'list'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-2 font-mono text-[11px] uppercase tracking-widest transition-colors ${
                tab === t
                  ? 'text-ink border-b-2 border-vermillion -mb-px bg-paper'
                  : 'text-ink-dim hover:text-ink'
              }`}
            >
              {t === 'map' ? 'Map · 地圖' : 'List · 列表'}
            </button>
          ))}
        </div>

        {tab === 'map' && (
          <div className="flex-1 relative z-0 min-h-0">
            <GoogleMap
              mapContainerClassName="absolute inset-0"
              center={initialCenter.current}
              zoom={16}
              options={MAP_OPTIONS}
              onLoad={setMap}
              onUnmount={() => setMap(null)}
              onIdle={handleIdle}
            >
              {selectedStation && infoPos && (
                <InfoWindow position={infoPos} onCloseClick={() => setSelectedStation(null)}>
                  <div className="text-sm" style={{ fontFamily: '"Noto Sans TC", system-ui, sans-serif' }}>
                    <p className="font-semibold mb-1" style={{ color: '#181311' }}>{selectedStation.name}</p>
                    <p style={{ color: '#3a322d' }}>
                      🚲 {selectedStation.bikes} 可借　🅿️ {selectedStation.slots} 可還
                    </p>
                    <button
                      onClick={() => { onSelect(selectedStation); onClose() }}
                      className="mt-2 w-full text-xs font-mono uppercase tracking-widest px-3 py-1.5"
                      style={{ background: '#c83a1f', color: '#f1e8d0' }}
                    >
                      選擇此站 ›
                    </button>
                  </div>
                </InfoWindow>
              )}
            </GoogleMap>
          </div>
        )}

        {tab === 'list' && (
          <div className="flex-1 flex flex-col overflow-hidden bg-paper">
            <div className="px-4 py-3 border-b border-rule-soft">
              <input
                type="text"
                placeholder="搜尋站點名稱…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full bg-paper-deep border border-rule-soft px-3 py-2 text-sm text-ink placeholder-ink-ghost outline-none focus:border-vermillion font-display"
              />
            </div>
            <ul className="flex-1 overflow-y-auto divide-y divide-rule-soft">
              {listStations.map((s) => {
                const dist = userLocation ? Math.round(haversineDistance(userLocation, s)) : null
                return (
                  <li key={s.id}>
                    <button
                      onClick={() => { onSelect(s); onClose() }}
                      className="w-full text-left px-4 py-3 hover:bg-paper-deep flex justify-between items-center transition-colors group"
                    >
                      <div className="min-w-0">
                        <p className="font-display font-semibold text-ink group-hover:text-vermillion truncate"
                           style={{ fontVariationSettings: "'opsz' 144" }}>
                          {s.name}
                        </p>
                        <p className="text-[11px] font-mono text-ink-dim mt-0.5 tabular-nums">
                          🚲 {s.bikes} 可借　🅿️ {s.slots} 可還
                        </p>
                      </div>
                      {dist !== null && (
                        <span className="text-[11px] font-mono text-ink-dim tabular-nums shrink-0 ml-3">
                          {dist >= 1000 ? `${(dist / 1000).toFixed(1)}km` : `${dist}m`}
                        </span>
                      )}
                    </button>
                  </li>
                )
              })}
              {listStations.length === 0 && (
                <li className="px-4 py-12 text-center">
                  <p className="font-display italic text-ink-dim text-lg">找不到符合的站點</p>
                </li>
              )}
            </ul>
          </div>
        )}
      </>
    </Modal>
  )
}
