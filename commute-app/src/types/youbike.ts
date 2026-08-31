export interface YoubikeStation {
  id: string
  name: string
  lat: number
  lng: number
  bikes: number
  slots: number
  total: number
}

export type AvailabilityTier = 'green' | 'yellow' | 'red'

/** Returns tier based on the relevant count (bikes for rent, slots for return). */
export function getAvailabilityTier(count: number): AvailabilityTier {
  if (count > 5) return 'green'
  if (count >= 1) return 'yellow'
  return 'red'
}
