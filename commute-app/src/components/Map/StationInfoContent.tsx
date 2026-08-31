import type { YoubikeStation } from '../../types/youbike'
import { haversineDistance } from './markerUtils'

interface Props {
  station: YoubikeStation
  userLocation: { lat: number; lng: number } | null
}

export function StationInfoContent({ station, userLocation }: Props) {
  const distanceM = userLocation
    ? Math.round(haversineDistance(userLocation, station))
    : null

  const distanceLabel =
    distanceM !== null
      ? distanceM >= 1000
        ? `${(distanceM / 1000).toFixed(1)} km`
        : `${distanceM} m`
      : null

  return (
    <div className="text-sm leading-relaxed min-w-[140px]">
      <p className="font-semibold mb-1">{station.name}</p>
      <p>🚲 Bikes: {station.bikes}</p>
      <p>🅿️ Slots: {station.slots}</p>
      {distanceLabel && <p>📍 {distanceLabel} away</p>}
    </div>
  )
}
