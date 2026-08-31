import { useEffect, useState } from 'react'
import { fetchNearestTrainStation } from '../services/api'
import type { TrainStation } from '../types/train'

interface Result {
  station: TrainStation | null
  loading: boolean
  error: string | null
}

/** One-shot fetch — re-runs when coordinates change. */
export function useNearestTrainStation(
  lat: number | null,
  lng: number | null,
): Result {
  const [station, setStation] = useState<TrainStation | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (lat === null || lng === null) return
    let cancelled = false
    setLoading(true)
    setError(null)
    fetchNearestTrainStation(lat, lng)
      .then((s) => { if (!cancelled) setStation(s) })
      .catch((err) => { if (!cancelled) setError(err instanceof Error ? err.message : 'Unknown error') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [lat, lng])

  return { station, loading, error }
}
