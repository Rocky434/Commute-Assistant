import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchTrains } from '../services/api'
import type { TrainService } from '../types/train'
import { usePageVisibility } from './usePageVisibility'

const INTERVAL_MS = 60_000

interface Result {
  services: TrainService[]
  loading: boolean
  error: string | null
  lastUpdated: Date | null
  refresh: () => void
}

export function useTrainServices(
  from: string | null,
  to: string | null,
): Result {
  const [services, setServices] = useState<TrainService[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const pageVisible = usePageVisibility()
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const doFetch = useCallback(async () => {
    if (!from || !to) return
    setLoading(true)
    setError(null)
    try {
      const data = await fetchTrains(from, to)
      setServices(data)
      setLastUpdated(new Date())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [from, to])

  const refresh = useCallback(() => {
    doFetch()
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [doFetch])

  useEffect(() => {
    if (!from || !to) return
    doFetch()
  }, [from, to, doFetch])

  useEffect(() => {
    if (!from || !to || !pageVisible) {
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
  }, [from, to, pageVisible, doFetch])

  return { services, loading, error, lastUpdated, refresh }
}
