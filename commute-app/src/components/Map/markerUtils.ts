import type { AvailabilityTier } from '../../types/youbike'

/** SVG circle icons — built once at module load, never recreated per render. */
function svgIcon(fill: string): google.maps.Icon {
  const encoded = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16">` +
      `<circle cx="8" cy="8" r="8" fill="${fill}"/>` +
      `</svg>`,
  )
  return {
    url: `data:image/svg+xml;charset=UTF-8,${encoded}`,
    scaledSize: new google.maps.Size(16, 16),
    anchor: new google.maps.Point(8, 8),
  }
}

// Built lazily so the google global is available when first called
const _icons: Partial<Record<AvailabilityTier, google.maps.Icon>> = {}

export function getMarkerIcon(tier: AvailabilityTier): google.maps.Icon {
  if (!_icons[tier]) {
    const fill =
      tier === 'green' ? '#22c55e' : tier === 'yellow' ? '#eab308' : '#ef4444'
    _icons[tier] = svgIcon(fill)
  }
  return _icons[tier]!
}

/** Haversine distance in metres between two WGS-84 points. */
export function haversineDistance(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const R = 6_371_000
  const phi1 = (a.lat * Math.PI) / 180
  const phi2 = (b.lat * Math.PI) / 180
  const dphi = ((b.lat - a.lat) * Math.PI) / 180
  const dlam = ((b.lng - a.lng) * Math.PI) / 180
  const x =
    Math.sin(dphi / 2) ** 2 +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dlam / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(x))
}
