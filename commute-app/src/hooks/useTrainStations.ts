import { useEffect, useState } from 'react'
import { fetchAllTrainStations } from '../services/api'
import type { TrainStation } from '../types/train'

/** Fetches the full TRA station list once; used for autocomplete. */
export function useTrainStations(): TrainStation[] {
  const [stations, setStations] = useState<TrainStation[]>([])

  useEffect(() => {
    fetchAllTrainStations()
      .then(setStations)
      .catch(() => { /* non-critical; autocomplete just won't work */ })
  }, [])

  return stations
}
