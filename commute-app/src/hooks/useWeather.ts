import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchWeather } from '../services/api'
import type { WeatherData } from '../types/weather'
import { usePageVisibility } from './usePageVisibility'

const INTERVAL_MS = 10 * 60_000 // 10 minutes

interface Result {
  weather: WeatherData | null
  loading: boolean
  error: string | null
}

export function useWeather(lat: number | null, lng: number | null): Result {
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const pageVisible = usePageVisibility()
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const doFetch = useCallback(async () => {
    if (lat === null || lng === null) return
    setLoading(true)
    setError(null)
    try {
      const data = await fetchWeather(lat, lng)
      setWeather(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [lat, lng])

  useEffect(() => {
    doFetch()
  }, [doFetch])

  useEffect(() => {
    if (lat === null || lng === null || !pageVisible) {
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
      return
    }
    intervalRef.current = setInterval(doFetch, INTERVAL_MS)
    return () => {
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [lat, lng, pageVisible, doFetch])

  return { weather, loading, error }
}
