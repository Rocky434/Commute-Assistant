import { useEffect, useRef } from 'react'
import { type AvailabilityTier, type YoubikeStation, getAvailabilityTier } from '../../types/youbike'
import { getMarkerIcon } from './markerUtils'

interface MarkerEntry {
  marker: google.maps.Marker
  tier: AvailabilityTier
}

interface Params {
  map: google.maps.Map | null
  stations: YoubikeStation[]
  mode: 'rent' | 'return'
  onMarkerClick: (station: YoubikeStation, marker: google.maps.Marker) => void
}

/**
 * Manages Google Maps markers imperatively — outside React's render cycle.
 *
 * On each stations update:
 *  - New stations    → create marker + attach click listener
 *  - Orphaned marker → re-attach to current map (handles map remount, e.g.
 *                       when the picker switches between map / list tabs)
 *  - Changed tier    → setIcon() only (no unmount/remount)
 *  - Removed station → setMap(null) + delete from ref
 */
export function useYoubikeMarkers({ map, stations, mode, onMarkerClick }: Params): void {
  const markersRef = useRef<Map<string, MarkerEntry>>(new Map())
  // Keep onMarkerClick stable in the effect without listing it as a dep
  const onClickRef = useRef(onMarkerClick)
  onClickRef.current = onMarkerClick

  useEffect(() => {
    if (!map) return

    const incoming = new Set(stations.map((s) => s.id))

    // Add, re-attach, or update markers
    for (const station of stations) {
      const count = mode === 'rent' ? station.bikes : station.slots
      const tier = getAvailabilityTier(count)
      const existing = markersRef.current.get(station.id)

      if (!existing) {
        const marker = new google.maps.Marker({
          position: { lat: station.lat, lng: station.lng },
          map,
          icon: getMarkerIcon(tier),
          title: station.name,
        })
        marker.addListener('click', () => onClickRef.current(station, marker))
        markersRef.current.set(station.id, { marker, tier })
      } else {
        // After a map unmount/remount (tab switch in the picker), the marker
        // is still alive but anchored to the destroyed map. Re-anchor it.
        if (existing.marker.getMap() !== map) {
          existing.marker.setMap(map)
        }
        if (existing.tier !== tier) {
          existing.marker.setIcon(getMarkerIcon(tier))
          existing.tier = tier
        }
      }
    }

    // Remove stale markers
    for (const [id, { marker }] of markersRef.current) {
      if (!incoming.has(id)) {
        marker.setMap(null)
        markersRef.current.delete(id)
      }
    }
  }, [map, stations, mode])

  // Clean up all markers when the component unmounts
  useEffect(() => {
    return () => {
      for (const { marker } of markersRef.current.values()) {
        marker.setMap(null)
      }
      markersRef.current.clear()
    }
  }, [])
}
