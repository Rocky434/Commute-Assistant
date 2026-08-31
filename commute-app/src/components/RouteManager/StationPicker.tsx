import { CircleMarker, MapContainer, Popup, TileLayer } from 'react-leaflet'
import { useMemo, useRef, useState } from 'react'
import type { YoubikeStation } from '../../types/youbike'
import { getAvailabilityTier } from '../../types/youbike'
import { useYoubikeStations } from '../../hooks/useYoubikeStations'
import { haversineDistance } from '../Map/markerUtils'
import {
  MapBoundsObserver,
  OSM_ATTRIBUTION,
  OSM_TILE_URL,
  isInsideBounds,
  type MapBounds,
  type MapCoordinates,
} from '../Map/leafletMap'
import { Modal } from '../Modal'

const DEFAULT_CENTER: MapCoordinates = { lat: 25.0478, lng: 121.517 }

interface Props {
  legMode: 'rent' | 'return'
  userLocation?: { lat: number; lng: number } | null
  onSelect: (station: YoubikeStation) => void
  onClose: () => void
}

export function StationPicker({ legMode, userLocation, onSelect, onClose }: Props) {
  const [tab, setTab] = useState<'map' | 'list'>('map')
  const [query, setQuery] = useState('')
  const [bounds, setBounds] = useState<MapBounds | null>(null)

  const { stations: allStations } = useYoubikeStations({})
  const initialCenter = useRef(userLocation ?? DEFAULT_CENTER)

  const visibleStations = useMemo(() => {
    if (!bounds) return allStations
    return allStations.filter((station) => isInsideBounds(station, bounds))
  }, [allStations, bounds])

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
            <MapContainer
              className="absolute inset-0"
              center={[initialCenter.current.lat, initialCenter.current.lng]}
              zoom={16}
            >
              <TileLayer attribution={OSM_ATTRIBUTION} url={OSM_TILE_URL} />
              <MapBoundsObserver onChange={setBounds} />
              {visibleStations.map((station) => {
                const tier = getAvailabilityTier(legMode === 'rent' ? station.bikes : station.slots)
                const color = tier === 'green' ? '#2a6940' : tier === 'yellow' ? '#b07410' : '#c83a1f'
                return (
                  <CircleMarker
                    key={station.id}
                    center={[station.lat, station.lng]}
                    radius={7}
                    pathOptions={{ color: '#1d1815', fillColor: color, fillOpacity: 0.9, weight: 1.5 }}
                  >
                    <Popup>
                      <div className="text-sm" style={{ fontFamily: '"Noto Sans TC", system-ui, sans-serif' }}>
                        <p className="font-semibold mb-1" style={{ color: '#181311' }}>{station.name}</p>
                        <p style={{ color: '#3a322d' }}>
                          🚲 {station.bikes} 可借　🅿️ {station.slots} 可還
                        </p>
                        <button
                          onClick={() => { onSelect(station); onClose() }}
                          className="mt-2 w-full text-xs font-mono uppercase tracking-widest px-3 py-1.5"
                          style={{ background: '#c83a1f', color: '#f1e8d0' }}
                        >
                          選擇此站 ›
                        </button>
                      </div>
                    </Popup>
                  </CircleMarker>
                )
              })}
            </MapContainer>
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
