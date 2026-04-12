import { useCallback, useEffect, useState } from 'react'
import { fetchStationTimetable, type StationTrain } from '../services/api'

interface Result {
  trains: StationTrain[]
  loading: boolean
  error: string | null
}

export function useStationTimetable(stationId: string | null): Result {
  const [trains, setTrains] = useState<StationTrain[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const doFetch = useCallback(async () => {
    if (!stationId) return
    setLoading(true)
    setError(null)
    try {
      const data = await fetchStationTimetable(stationId)
      setTrains(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [stationId])

  useEffect(() => {
    if (!stationId) return
    doFetch()
  }, [stationId, doFetch])

  return { trains, loading, error }
}
