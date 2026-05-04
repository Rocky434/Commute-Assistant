import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { GoogleMap } from '@react-google-maps/api'
import type { BusCity, BusRouteBetween, BusStation } from '../../types/bus'
import { fetchAllBusStops, fetchBusCities, fetchRoutesBetween } from '../../services/api'
import { Modal } from '../Modal'
import { useBusStopMarkers } from '../Map/useBusStopMarkers'

const DEFAULT_CENTER = { lat: 25.0478, lng: 121.517 }
const MAP_OPTIONS: google.maps.MapOptions = {
  disableDefaultUI: true,
  zoomControl: true,
  clickableIcons: false,
}
const VIEWPORT_LIMIT = 600

interface Bounds { north: number; south: number; east: number; west: number }

export interface BusMapPickResult {
  city: string
  cityName: string
  from: BusStation
  to: BusStation
  routes: BusRouteBetween[]
}

interface Props {
  initialCity: string | null
  userLocation: { lat: number; lng: number } | null
  onSelect: (result: BusMapPickResult) => void
  onClose: () => void
}

export function BusMapPickerModal({ initialCity, userLocation, onSelect, onClose }: Props) {
  // ---- City step --------------------------------------------------------
  const [cities, setCities] = useState<BusCity[]>([])
  const [loadingCities, setLoadingCities] = useState(true)
  const [city, setCity] = useState<BusCity | null>(null)

  useEffect(() => {
    fetchBusCities()
      .then((list) => {
        setCities(list)
        if (initialCity) {
          const c = list.find((x) => x.code === initialCity)
          if (c) setCity(c)
        }
      })
      .catch(() => {})
      .finally(() => setLoadingCities(false))
  }, [initialCity])

  // ---- Stops in city ----------------------------------------------------
  const [allStops, setAllStops] = useState<BusStation[]>([])
  const [loadingStops, setLoadingStops] = useState(false)
  const [stopsError, setStopsError] = useState<string | null>(null)

  useEffect(() => {
    if (!city) { setAllStops([]); return }
    setLoadingStops(true)
    setStopsError(null)
    fetchAllBusStops(city.code)
      .then(setAllStops)
      .catch((e: Error) => setStopsError(e.message))
      .finally(() => setLoadingStops(false))
  }, [city])

  // ---- Map / selection --------------------------------------------------
  const [map, setMap] = useState<google.maps.Map | null>(null)
  const [bounds, setBounds] = useState<Bounds | null>(null)
  const [from, setFrom] = useState<BusStation | null>(null)
  const [to, setTo] = useState<BusStation | null>(null)

  const handleIdle = useCallback(() => {
    if (!map) return
    const b = map.getBounds()
    if (!b) return
    const ne = b.getNorthEast()
    const sw = b.getSouthWest()
    setBounds({ north: ne.lat(), south: sw.lat(), east: ne.lng(), west: sw.lng() })
  }, [map])

  const visibleStops = useMemo(() => {
    if (!bounds) return []
    const inView = allStops.filter(
      (s) => s.lat <= bounds.north && s.lat >= bounds.south &&
             s.lng <= bounds.east && s.lng >= bounds.west,
    )
    return inView.length > VIEWPORT_LIMIT ? [] : inView
  }, [allStops, bounds])

  const tooManyStops = bounds !== null && allStops.length > 0 &&
    visibleStops.length === 0 && hasAnyInView(allStops, bounds)

  const handleStopClick = useCallback((station: BusStation) => {
    if (from && station.stationId === from.stationId) { setFrom(null); return }
    if (to && station.stationId === to.stationId) { setTo(null); return }
    if (!from) { setFrom(station); return }
    setTo(station)
  }, [from, to])

  useBusStopMarkers({
    map,
    stations: visibleStops,
    fromId: from?.stationId ?? null,
    toId: to?.stationId ?? null,
    onMarkerClick: handleStopClick,
  })

  const initialCenter = useRef<google.maps.LatLngLiteral>(DEFAULT_CENTER)
  useEffect(() => {
    if (!map || !city) return
    if (allStops.length > 0) {
      const target = userLocation && isInside(userLocation, allStops)
        ? userLocation
        : { lat: allStops[0].lat, lng: allStops[0].lng }
      map.panTo(target)
      map.setZoom(15)
    }
  }, [map, city, allStops, userLocation])

  // ---- Auto-import on second stop pick ----------------------------------
  // Once both stops are chosen we fetch matching routes and, on success,
  // call onSelect immediately. The intermediate panel shows a preview only
  // while the request is in flight or when the result is empty/errored.
  const [routes, setRoutes] = useState<BusRouteBetween[] | null>(null)
  const [loadingRoutes, setLoadingRoutes] = useState(false)
  const [routesError, setRoutesError] = useState<string | null>(null)

  // Latch — prevents double-import if React re-renders the effect
  const importedRef = useRef(false)

  useEffect(() => {
    if (!city || !from || !to) {
      setRoutes(null)
      setRoutesError(null)
      importedRef.current = false
      return
    }
    importedRef.current = false
    setLoadingRoutes(true)
    setRoutesError(null)
    fetchRoutesBetween(city.code, from.stationId, to.stationId)
      .then((list) => {
        setRoutes(list)
        if (list.length > 0 && !importedRef.current) {
          importedRef.current = true
          onSelect({ city: city.code, cityName: city.name, from, to, routes: list })
          onClose()
        }
      })
      .catch((e: Error) => setRoutesError(e.message))
      .finally(() => setLoadingRoutes(false))
  }, [city, from, to, onSelect, onClose])

  return (
    <Modal onClose={onClose} panelClassName="max-w-3xl h-[85vh]">
      <>
        {/* Header */}
        <div className="flex items-center gap-2 px-4 py-2 bg-ink text-paper">
          {city && (
            <button
              onClick={() => { setCity(null); setFrom(null); setTo(null); setRoutes(null) }}
              className="font-display italic text-paper hover:text-marigold transition-colors leading-none mr-1"
            >
              ←
            </button>
          )}
          <span className="font-display italic font-bold text-marigold bg-paper px-2 py-0.5 leading-none text-sm">公</span>
          <span className="font-mono text-[11px] uppercase tracking-widest flex-1 truncate">
            {city ? `${city.name} · 點選上下車站牌` : '選擇縣市'}
          </span>
          <button onClick={onClose} className="font-mono text-sm hover:text-marigold transition-colors leading-none px-1">×</button>
        </div>

        {/* Step 1 — city grid */}
        {!city && (
          loadingCities ? (
            <Spinner />
          ) : (
            <div className="flex-1 overflow-y-auto p-4">
              <p className="eyebrow mb-2">By City · 依縣市</p>
              <div className="grid grid-cols-3 gap-1.5">
                {cities.map((c) => (
                  <button
                    key={c.code}
                    onClick={() => setCity(c)}
                    className="flex flex-col items-center justify-center px-2 py-3 border border-rule-soft hover:border-ink hover:bg-ink hover:text-paper transition-colors"
                  >
                    <span className="font-display font-semibold text-base leading-tight"
                          style={{ fontVariationSettings: "'opsz' 144" }}>
                      {c.name}
                    </span>
                    <span className="font-mono text-[9px] uppercase tracking-widest opacity-70 mt-0.5">
                      {c.code}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )
        )}

        {/* Step 2 — map + selection bar + result panel */}
        {city && (
          <>
            <div className="grid grid-cols-2 divide-x divide-rule-soft border-b border-rule-soft bg-paper-deep">
              <SlotChip label="上車 · From" tone="pine" station={from} onClear={() => setFrom(null)} />
              <SlotChip label="下車 · To"   tone="vermillion" station={to}   onClear={() => setTo(null)} />
            </div>

            <div className="flex-1 relative z-0 min-h-0">
              {loadingStops && (
                <div className="absolute inset-0 flex items-center justify-center bg-paper/80 z-10">
                  <span className="font-mono text-[11px] uppercase tracking-widest text-ink-dim flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-marigold animate-pulse-dot" />
                    載入站牌… ({city.name})
                  </span>
                </div>
              )}
              {stopsError && (
                <div className="absolute inset-0 flex items-center justify-center bg-paper">
                  <p className="font-display italic text-vermillion">無法載入站牌：{stopsError}</p>
                </div>
              )}
              {tooManyStops && (
                <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-ink text-paper px-3 py-1 z-10 font-mono text-[10px] uppercase tracking-widest pointer-events-none">
                  zoom in 放大以顯示站牌
                </div>
              )}
              <GoogleMap
                mapContainerClassName="absolute inset-0"
                center={initialCenter.current}
                zoom={15}
                options={MAP_OPTIONS}
                onLoad={setMap}
                onUnmount={() => setMap(null)}
                onIdle={handleIdle}
              />
            </div>

            {/* Status panel — shown only while loading / on empty / on error.
                A successful query auto-imports and closes the modal. */}
            {from && to && (loadingRoutes || routesError || (routes && routes.length === 0)) && (
              <div className="border-t border-rule bg-paper-deep">
                {loadingRoutes && (
                  <div className="px-4 py-4 flex items-center justify-center gap-2 font-mono text-[11px] uppercase tracking-widest text-ink-dim">
                    <span className="w-2 h-2 rounded-full bg-marigold animate-pulse-dot" />
                    搜尋可搭路線…
                  </div>
                )}
                {routesError && (
                  <div className="px-4 py-4 text-center">
                    <p className="font-display italic text-vermillion mb-2">無法載入路線：{routesError}</p>
                    <button
                      onClick={() => setTo(null)}
                      className="font-mono text-[10px] uppercase tracking-widest text-ink-dim hover:text-vermillion underline underline-offset-2"
                    >
                      重新選下車站
                    </button>
                  </div>
                )}
                {routes && routes.length === 0 && !loadingRoutes && (
                  <div className="px-4 py-6 text-center">
                    <p className="font-display italic text-ink-dim text-lg mb-2">
                      這兩站之間沒有直達公車路線
                    </p>
                    <button
                      onClick={() => setTo(null)}
                      className="font-mono text-[10px] uppercase tracking-widest text-ink-dim hover:text-vermillion underline underline-offset-2"
                    >
                      重新選下車站
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </>
    </Modal>
  )
}

function SlotChip({
  label, tone, station, onClear,
}: { label: string; tone: 'pine' | 'vermillion'; station: BusStation | null; onClear: () => void }) {
  const dotCls = tone === 'pine' ? 'bg-pine' : 'bg-vermillion'
  return (
    <div className="px-4 py-2 flex items-center gap-2 min-w-0">
      <span className={`w-2.5 h-2.5 rounded-full ${dotCls} shrink-0`} />
      <div className="flex-1 min-w-0">
        <p className="eyebrow">{label}</p>
        {station ? (
          <p className="font-display font-semibold text-ink truncate text-sm leading-tight"
             style={{ fontVariationSettings: "'opsz' 144" }}>
            {station.name}
          </p>
        ) : (
          <p className="font-display italic text-ink-dim text-sm leading-tight">未選</p>
        )}
      </div>
      {station && (
        <button onClick={onClear} className="font-mono text-[10px] uppercase tracking-widest text-ink-dim hover:text-vermillion shrink-0">
          清除
        </button>
      )}
    </div>
  )
}

function Spinner() {
  return (
    <div className="flex items-center justify-center flex-1 py-12">
      <span className="font-mono text-[11px] uppercase tracking-widest text-ink-dim flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-marigold animate-pulse-dot" />
        loading…
      </span>
    </div>
  )
}

function isInside(loc: { lat: number; lng: number }, stops: BusStation[]): boolean {
  if (stops.length === 0) return false
  let minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity
  for (const s of stops) {
    if (s.lat < minLat) minLat = s.lat
    if (s.lat > maxLat) maxLat = s.lat
    if (s.lng < minLng) minLng = s.lng
    if (s.lng > maxLng) maxLng = s.lng
  }
  return loc.lat >= minLat && loc.lat <= maxLat && loc.lng >= minLng && loc.lng <= maxLng
}

function hasAnyInView(stops: BusStation[], bounds: Bounds): boolean {
  for (const s of stops) {
    if (s.lat <= bounds.north && s.lat >= bounds.south &&
        s.lng <= bounds.east && s.lng >= bounds.west) {
      return true
    }
  }
  return false
}
