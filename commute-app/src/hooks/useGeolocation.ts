import { useCallback, useEffect, useRef, useState } from 'react'

interface Location {
  lat: number
  lng: number
}

interface GeolocationResult {
  location: Location | null
  refresh: () => void
}

/** Watches geolocation continuously. Falls back to one-shot if watch unavailable. */
export function useGeolocation(): GeolocationResult {
  const [location, setLocation] = useState<Location | null>(null)
  const watchIdRef = useRef<number | null>(null)

  const refresh = useCallback(() => {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {},
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }, [])

  useEffect(() => {
    if (!navigator.geolocation) return

    // Start watching
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) =>
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {
        // Watch failed, try one-shot
        refresh()
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current)
      }
    }
  }, [refresh])

  return { location, refresh }
}
