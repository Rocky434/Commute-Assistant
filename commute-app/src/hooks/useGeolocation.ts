import { useCallback, useEffect, useRef, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { Geolocation } from '@capacitor/geolocation'

interface Location {
  lat: number
  lng: number
}

interface GeolocationResult {
  location: Location | null
  refresh: () => void
}

const isNative = Capacitor.isNativePlatform()

/** Watches geolocation continuously. Falls back to one-shot if watch unavailable. */
export function useGeolocation(): GeolocationResult {
  const [location, setLocation] = useState<Location | null>(null)
  const watchIdRef = useRef<number | null>(null)
  const nativeWatchIdRef = useRef<string | null>(null)

  const refresh = useCallback(async () => {
    if (isNative) {
      try {
        await Geolocation.requestPermissions()
        const pos = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 10000,
        })
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude })
      } catch {
        /* permission denied or unavailable */
      }
      return
    }
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {},
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }, [])

  useEffect(() => {
    let cancelled = false

    if (isNative) {
      ;(async () => {
        try {
          await Geolocation.requestPermissions()
          if (cancelled) return
          const id = await Geolocation.watchPosition(
            { enableHighAccuracy: true, timeout: 10000 },
            (pos, err) => {
              if (err || !pos) return
              setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude })
            },
          )
          if (cancelled) {
            Geolocation.clearWatch({ id })
            return
          }
          nativeWatchIdRef.current = id
        } catch {
          refresh()
        }
      })()
      return () => {
        cancelled = true
        const id = nativeWatchIdRef.current
        if (id) Geolocation.clearWatch({ id })
      }
    }

    if (!navigator.geolocation) return

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) =>
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {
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
