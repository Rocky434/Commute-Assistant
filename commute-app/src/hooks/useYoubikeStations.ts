import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchYoubikeStations } from '../services/api'
import type { YoubikeStation } from '../types/youbike'
import { usePageVisibility } from './usePageVisibility'

const INTERVAL_ACTIVE = 20_000
const INTERVAL_HIDDEN = 60_000

interface Options {
  lat?: number
  lng?: number
  /** Set to false to pause polling (e.g. when map is off-screen). */
  enabled?: boolean
}

interface Result {
  stations: YoubikeStation[]
  loading: boolean
  error: string | null
  lastUpdated: Date | null
  refresh: () => void
}

export function useYoubikeStations(options: Options = {}): Result {
  const { lat, lng, enabled = true } = options

  const [stations, setStations] = useState<YoubikeStation[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  const pageVisible = usePageVisibility()
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const doFetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchYoubikeStations(lat, lng)
      setStations(data)
      setLastUpdated(new Date())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [lat, lng])

  const refresh = useCallback(() => {
    doFetch()
    // Reset interval so the next automatic poll is a full interval away
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [doFetch])

  // Fetch immediately on mount or when coordinates change
  useEffect(() => {
    if (!enabled) return
    doFetch()
  }, [enabled, doFetch])

  // Manage the polling interval — recreate whenever visibility or enabled changes
  useEffect(() => {
    if (!enabled) {
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
      return
    }

    const interval = pageVisible ? INTERVAL_ACTIVE : INTERVAL_HIDDEN
    intervalRef.current = setInterval(doFetch, interval)

    return () => {
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [enabled, pageVisible, doFetch])

  return { stations, loading, error, lastUpdated, refresh }
}
