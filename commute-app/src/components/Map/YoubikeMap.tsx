import { GoogleMap, InfoWindow } from '@react-google-maps/api'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { YoubikeStation } from '../../types/youbike'
import { useGeolocation } from '../../hooks/useGeolocation'
import { useIntersectionObserver } from '../../hooks/useIntersectionObserver'
import { useYoubikeStations } from '../../hooks/useYoubikeStations'
import { StationInfoContent } from './StationInfoContent'
import { useYoubikeMarkers } from './useYoubikeMarkers'

const DEFAULT_CENTER = { lat: 25.0478, lng: 121.517 }
const MAP_OPTIONS: google.maps.MapOptions = {
  disableDefaultUI: true,
  zoomControl: true,
  clickableIcons: false,
}

interface Bounds { north: number; south: number; east: number; west: number }

interface Props {
  mode: 'rent' | 'return'
}

export function YoubikeMap({ mode }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<google.maps.Map | null>(null)

  const { location: userLocation } = useGeolocation()
  const mapVisible = useIntersectionObserver(containerRef)

  // Fetch ALL stations once (no radius filter); backend caches them.
  const { stations: allStations } = useYoubikeStations({ enabled: mapVisible })

  // Filter by current map viewport so only visible stations get markers.
  const [bounds, setBounds] = useState<Bounds | null>(null)

  const visibleStations = useMemo(() => {
    if (!bounds) return allStations
    return allStations.filter(
      (s) =>
        s.lat <= bounds.north &&
        s.lat >= bounds.south &&
        s.lng <= bounds.east &&
        s.lng >= bounds.west,
    )
  }, [allStations, bounds])

  // Pan to user location once when map + location are ready.
  const hasCenteredRef = useRef(false)
  useEffect(() => {
    if (map && userLocation && !hasCenteredRef.current) {
      map.panTo(userLocation)
      hasCenteredRef.current = true
    }
  }, [map, userLocation])

  // Update bounds on every idle (after pan or zoom).
  const handleIdle = useCallback(() => {
    if (!map) return
    const b = map.getBounds()
    if (!b) return
    const ne = b.getNorthEast()
    const sw = b.getSouthWest()
    setBounds({ north: ne.lat(), south: sw.lat(), east: ne.lng(), west: sw.lng() })
  }, [map])

  const [selectedStation, setSelectedStation] = useState<YoubikeStation | null>(null)
  const [infoPos, setInfoPos] = useState<google.maps.LatLngLiteral | null>(null)

  const handleMarkerClick = useCallback((station: YoubikeStation) => {
    setSelectedStation(station)
    setInfoPos({ lat: station.lat, lng: station.lng })
  }, [])

  const handleMapLoad = useCallback((m: google.maps.Map) => setMap(m), [])

  useYoubikeMarkers({ map, stations: visibleStations, mode, onMarkerClick: handleMarkerClick })

  return (
    <div ref={containerRef} className="h-full w-full">
      <GoogleMap
        mapContainerClassName="h-full w-full"
        center={DEFAULT_CENTER}
        zoom={15}
        options={MAP_OPTIONS}
        onLoad={handleMapLoad}
        onUnmount={() => setMap(null)}
        onIdle={handleIdle}
      >
        {selectedStation && infoPos && (
          <InfoWindow
            position={infoPos}
            onCloseClick={() => setSelectedStation(null)}
          >
            <StationInfoContent station={selectedStation} userLocation={userLocation} />
          </InfoWindow>
        )}
      </GoogleMap>
    </div>
  )
}
