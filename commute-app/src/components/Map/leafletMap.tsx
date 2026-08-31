import { useEffect } from 'react'
import { useMap, useMapEvents } from 'react-leaflet'
import type { LatLngBounds } from 'leaflet'

export interface MapCoordinates {
  lat: number
  lng: number
}

export interface MapBounds {
  north: number
  south: number
  east: number
  west: number
}

export const OSM_TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
export const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'

function boundsToObject(bounds: LatLngBounds): MapBounds {
  return {
    north: bounds.getNorth(),
    south: bounds.getSouth(),
    east: bounds.getEast(),
    west: bounds.getWest(),
  }
}

/** Reports the map viewport so callers only render markers that are in view. */
export function MapBoundsObserver({ onChange }: { onChange: (bounds: MapBounds) => void }) {
  const map = useMapEvents({
    moveend: () => onChange(boundsToObject(map.getBounds())),
    zoomend: () => onChange(boundsToObject(map.getBounds())),
  })

  useEffect(() => {
    onChange(boundsToObject(map.getBounds()))
  }, [map, onChange])

  return null
}

/** Moves the map only when the desired centre actually changes. */
export function MapFocus({ center, zoom = 15 }: { center: MapCoordinates; zoom?: number }) {
  const map = useMap()

  useEffect(() => {
    map.setView([center.lat, center.lng], zoom)
  }, [center.lat, center.lng, map, zoom])

  return null
}

export function isInsideBounds(point: MapCoordinates, bounds: MapBounds): boolean {
  return point.lat <= bounds.north && point.lat >= bounds.south &&
    point.lng <= bounds.east && point.lng >= bounds.west
}
