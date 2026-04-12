export interface YouBikeLeg {
  kind: 'youbike'
  id: string
  stationId: string | null
  stationName: string | null
  stationLat: number | null
  stationLng: number | null
  legMode: 'rent' | 'return'
}

export interface TrainLeg {
  kind: 'train'
  id: string
  fromStationId: string | null
  fromStationName: string | null
  toStationId: string | null
  toStationName: string | null
}

export type RouteLeg = YouBikeLeg | TrainLeg

export interface CommuteRoute {
  id: string
  name: string
  legs: RouteLeg[]
  /** Coordinates for weather — taken from first leg with a known location. */
  weatherLat: number | null
  weatherLng: number | null
}
