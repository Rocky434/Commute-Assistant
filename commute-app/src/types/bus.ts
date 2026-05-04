export interface BusCity {
  code: string
  name: string
}

export interface BusStation {
  stationId: string
  name: string
  lat: number
  lng: number
}

/** A route that visits the boarding stop before the alighting stop. */
export interface BusRouteBetween {
  routeUid: string
  routeName: string
  direction: number
  destination: string
  boardSeq: number
  alightSeq: number
  stopCount: number
  estimateSec: number | null
  stopStatus: number
}
