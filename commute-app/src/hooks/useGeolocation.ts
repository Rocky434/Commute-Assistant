import { useCallback, useEffect, useState } from 'react'

interface Location {
  lat: number
  lng: number
}

interface GeolocationResult {
  location: Location | null
  refresh: () => void
}

/** One-shot geolocation. Call refresh() to re-request. */
export function useGeolocation(): GeolocationResult {
  const [location, setLocation] = useState<Location | null>(null)

  const refresh = useCallback(() => {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setLocation(null),
    )
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { location, refresh }
}
