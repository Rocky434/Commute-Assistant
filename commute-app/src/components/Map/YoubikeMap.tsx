import { CircleMarker, MapContainer, Popup, TileLayer } from 'react-leaflet'
import { useEffect, useMemo, useRef, useState } from 'react'
import { getAvailabilityTier } from '../../types/youbike'
import { useGeolocation } from '../../hooks/useGeolocation'
import { useIntersectionObserver } from '../../hooks/useIntersectionObserver'
import { useYoubikeStations } from '../../hooks/useYoubikeStations'
import { StationInfoContent } from './StationInfoContent'
import {
  MapBoundsObserver,
  MapFocus,
  OSM_ATTRIBUTION,
  OSM_TILE_URL,
  isInsideBounds,
  type MapCoordinates,
  type MapBounds,
} from './leafletMap'

const DEFAULT_CENTER: MapCoordinates = { lat: 25.0478, lng: 121.517 }

interface Props {
  mode: 'rent' | 'return'
}

export function YoubikeMap({ mode }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [mapCenter, setMapCenter] = useState<MapCoordinates>(DEFAULT_CENTER)

  const { location: userLocation } = useGeolocation()
  const mapVisible = useIntersectionObserver(containerRef)

  // Fetch ALL stations once (no radius filter); backend caches them.
  const { stations: allStations } = useYoubikeStations({ enabled: mapVisible })

  // Filter by current map viewport so only visible stations get markers.
  const [bounds, setBounds] = useState<MapBounds | null>(null)

  const visibleStations = useMemo(() => {
    if (!bounds) return allStations
    return allStations.filter((station) => isInsideBounds(station, bounds))
  }, [allStations, bounds])

  // Pan to user location once when map + location are ready.
  const hasCenteredRef = useRef(false)
  useEffect(() => {
    if (userLocation && !hasCenteredRef.current) {
      setMapCenter(userLocation)
      hasCenteredRef.current = true
    }
  }, [userLocation])

  return (
    <div ref={containerRef} className="h-full w-full">
      <MapContainer
        className="h-full w-full"
        center={[DEFAULT_CENTER.lat, DEFAULT_CENTER.lng]}
        zoom={15}
      >
        <TileLayer attribution={OSM_ATTRIBUTION} url={OSM_TILE_URL} />
        <MapFocus center={mapCenter} />
        <MapBoundsObserver onChange={setBounds} />
        {visibleStations.map((station) => {
          const tier = getAvailabilityTier(mode === 'rent' ? station.bikes : station.slots)
          const color = tier === 'green' ? '#2a6940' : tier === 'yellow' ? '#b07410' : '#c83a1f'
          return (
            <CircleMarker
              key={station.id}
              center={[station.lat, station.lng]}
              radius={7}
              pathOptions={{ color: '#1d1815', fillColor: color, fillOpacity: 0.9, weight: 1.5 }}
            >
              <Popup>
                <StationInfoContent station={station} userLocation={userLocation} />
              </Popup>
            </CircleMarker>
          )
        })}
      </MapContainer>
    </div>
  )
}
