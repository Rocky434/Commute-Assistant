import { useEffect, useRef } from 'react'
import type { BusStation } from '../../types/bus'

type Role = 'idle' | 'from' | 'to'

interface MarkerEntry {
  marker: google.maps.Marker
  role: Role
}

interface Params {
  map: google.maps.Map | null
  stations: BusStation[]
  fromId: string | null
  toId: string | null
  onMarkerClick: (station: BusStation) => void
}

const ICON_CACHE: Partial<Record<Role, google.maps.Icon>> = {}

function iconFor(role: Role): google.maps.Icon {
  if (ICON_CACHE[role]) return ICON_CACHE[role]!
  const fill = role === 'from' ? '#2a6940' : role === 'to' ? '#c83a1f' : '#b07410'
  const stroke = role === 'idle' ? '#7a4f08' : '#1d1815'
  const size = role === 'idle' ? 8 : 14
  const svg = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size * 2}" height="${size * 2}">` +
      `<circle cx="${size}" cy="${size}" r="${size - 1}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>` +
      `</svg>`,
  )
  ICON_CACHE[role] = {
    url: `data:image/svg+xml;charset=UTF-8,${svg}`,
    scaledSize: new google.maps.Size(size * 2, size * 2),
    anchor: new google.maps.Point(size, size),
  }
  return ICON_CACHE[role]!
}

/**
 * Imperative marker manager for the bus stop picker.
 *
 * Bus cities have thousands of stops, so the caller filters by viewport bounds
 * before passing them in. This hook diffs the stations list against existing
 * markers and only touches what changed.
 */
export function useBusStopMarkers({
  map, stations, fromId, toId, onMarkerClick,
}: Params): void {
  const markersRef = useRef<Map<string, MarkerEntry>>(new Map())
  const onClickRef = useRef(onMarkerClick)
  onClickRef.current = onMarkerClick

  useEffect(() => {
    if (!map) return

    const incoming = new Set(stations.map((s) => s.stationId))

    for (const station of stations) {
      const role: Role =
        station.stationId === fromId ? 'from'
        : station.stationId === toId ? 'to'
        : 'idle'
      const existing = markersRef.current.get(station.stationId)

      if (!existing) {
        const marker = new google.maps.Marker({
          position: { lat: station.lat, lng: station.lng },
          map,
          icon: iconFor(role),
          title: station.name,
          zIndex: role === 'idle' ? 1 : 10,
        })
        marker.addListener('click', () => onClickRef.current(station))
        markersRef.current.set(station.stationId, { marker, role })
      } else {
        if (existing.marker.getMap() !== map) existing.marker.setMap(map)
        if (existing.role !== role) {
          existing.marker.setIcon(iconFor(role))
          existing.marker.setZIndex(role === 'idle' ? 1 : 10)
          existing.role = role
        }
      }
    }

    // A selected stop must remain visible even if it scrolls outside the
    // viewport-culled `stations` list, otherwise its marker would vanish.
    for (const [id, entry] of markersRef.current) {
      const isSelected = id === fromId || id === toId
      if (!incoming.has(id) && !isSelected) {
        entry.marker.setMap(null)
        markersRef.current.delete(id)
      }
    }
  }, [map, stations, fromId, toId])

  useEffect(() => {
    return () => {
      for (const { marker } of markersRef.current.values()) {
        marker.setMap(null)
      }
      markersRef.current.clear()
    }
  }, [])
}
