import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchRoutesBetween } from '../services/api'
import type { BusRouteBetween } from '../types/bus'
import { usePageVisibility } from './usePageVisibility'

const INTERVAL_MS = 30_000

interface Result {
  routes: BusRouteBetween[] | null
  loading: boolean
  error: string | null
  lastUpdated: Date | null
  refresh: () => void
}

export function useBusRoutesEta(
  city: string | null,
  fromStationId: string | null,
  toStationId: string | null,
): Result {
  const [routes, setRoutes] = useState<BusRouteBetween[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const pageVisible = usePageVisibility()
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const ready = !!(city && fromStationId && toStationId)

  const doFetch = useCallback(async () => {
    if (!city || !fromStationId || !toStationId) return
    setLoading(true)
    setError(null)
    try {
      const data = await fetchRoutesBetween(city, fromStationId, toStationId)
      setRoutes(data)
      setLastUpdated(new Date())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [city, fromStationId, toStationId])

  const refresh = useCallback(() => { doFetch() }, [doFetch])

  useEffect(() => {
    if (!ready) return
    doFetch()
  }, [ready, doFetch])

  useEffect(() => {
    if (!ready || !pageVisible) {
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
  }, [ready, pageVisible, doFetch])

  return { routes, loading, error, lastUpdated, refresh }
}
