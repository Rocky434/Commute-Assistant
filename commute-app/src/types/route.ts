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

/** A bus route serving the boarding → alighting stop pair. */
export interface BusRouteRef {
  routeUid: string
  routeName: string
  direction: number              // 0=去程, 1=返程
  destination: string
}

export interface BusLeg {
  kind: 'bus'
  id: string
  city: string | null            // TDX city code, e.g. "Taipei"
  cityName: string | null        // Display, e.g. "臺北市"
  // Boarding stop
  fromStationId: string | null
  fromStationName: string | null
  fromLat: number | null
  fromLng: number | null
  // Alighting stop
  toStationId: string | null
  toStationName: string | null
  toLat: number | null
  toLng: number | null
  // All matching routes from from → to, imported automatically
  routes: BusRouteRef[]
}

export type RouteLeg = YouBikeLeg | TrainLeg | BusLeg

export interface CommuteRoute {
  id: string
  name: string
  legs: RouteLeg[]
  /** Coordinates for weather — taken from first leg with a known location. */
  weatherLat: number | null
  weatherLng: number | null
}
