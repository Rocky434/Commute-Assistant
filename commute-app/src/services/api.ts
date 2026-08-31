import type { YoubikeStation } from '../types/youbike'
import type { TrainService, TrainStation } from '../types/train'
import type { WeatherData } from '../types/weather'
import type { BusCity, BusRouteBetween, BusStation } from '../types/bus'

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')

async function get<T>(path: string, params?: Record<string, string | number>): Promise<T> {
  const base = API_BASE || window.location.origin
  const url = new URL(path, base.endsWith('/') ? base : base + '/')
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      url.searchParams.set(k, String(v))
    }
  }
  const res = await fetch(url.toString())
  if (!res.ok) throw new Error(`${path} → ${res.status}`)
  return res.json() as Promise<T>
}

export function fetchYoubikeStations(lat?: number, lng?: number): Promise<YoubikeStation[]> {
  const p: Record<string, number> = {}
  if (lat !== undefined) p.lat = lat
  if (lng !== undefined) p.lng = lng
  return get('/api/youbike', p)
}

export function fetchNearbyYoubike(
  lat: number,
  lng: number,
  radius = 500,
): Promise<YoubikeStation[]> {
  return get('/api/youbike/nearby', { lat, lng, radius })
}

export function fetchTrains(from: string, to: string): Promise<TrainService[]> {
  return get<{ train_no: string; departure: string; arrival: string; delay_min: number }[]>(
    '/api/trains',
    { from, to },
  ).then((raw) =>
    raw.map((s) => ({
      trainNo: s.train_no,
      departure: s.departure,
      arrival: s.arrival,
      delayMin: s.delay_min,
    })),
  )
}

export function fetchNearestTrainStation(lat: number, lng: number): Promise<TrainStation> {
  return get<{ id: string; name: string; lat: number; lng: number; county: string }>(
    '/api/trains/nearest',
    { lat, lng },
  ).then((s) => ({ id: s.id, name: s.name, lat: s.lat, lng: s.lng, county: s.county ?? '' }))
}

export function fetchAllTrainStations(): Promise<TrainStation[]> {
  return get<{ id: string; name: string; lat: number; lng: number; county: string }[]>(
    '/api/trains/stations',
  ).then((raw) => raw.map((s) => ({ id: s.id, name: s.name, lat: s.lat, lng: s.lng, county: s.county ?? '' })))
}

export interface TrainCounty {
  name: string
  count: number
}

export function fetchTrainCounties(): Promise<TrainCounty[]> {
  return get<TrainCounty[]>('/api/trains/counties')
}

export function fetchStationsByCounty(county: string): Promise<TrainStation[]> {
  return get<{ id: string; name: string; lat: number; lng: number; county: string }[]>(
    `/api/trains/counties/${encodeURIComponent(county)}/stations`,
  ).then((raw) => raw.map((s) => ({ id: s.id, name: s.name, lat: s.lat, lng: s.lng, county: s.county ?? '' })))
}

// ---- Bus ----------------------------------------------------------------

export function fetchBusCities(): Promise<BusCity[]> {
  return get<BusCity[]>('/api/bus/cities')
}

interface RawStation { station_id: string; name: string; lat: number; lng: number }

export function searchBusStops(city: string, q: string, limit = 50): Promise<BusStation[]> {
  return get<RawStation[]>('/api/bus/stops', { city, q, limit }).then((raw) =>
    raw.map((s) => ({ stationId: s.station_id, name: s.name, lat: s.lat, lng: s.lng })),
  )
}

export function nearbyBusStops(
  city: string, lat: number, lng: number, radius = 800,
): Promise<BusStation[]> {
  return get<RawStation[]>('/api/bus/stops/nearby', { city, lat, lng, radius }).then((raw) =>
    raw.map((s) => ({ stationId: s.station_id, name: s.name, lat: s.lat, lng: s.lng })),
  )
}

export function fetchAllBusStops(city: string): Promise<BusStation[]> {
  return get<RawStation[]>('/api/bus/stops/all', { city }).then((raw) =>
    raw.map((s) => ({ stationId: s.station_id, name: s.name, lat: s.lat, lng: s.lng })),
  )
}

interface RawRouteBetween {
  route_uid: string
  route_name: string
  direction: number
  destination: string
  board_seq: number
  alight_seq: number
  stop_count: number
  estimate_sec: number | null
  stop_status: number
}

export function fetchRoutesBetween(
  city: string, fromStationId: string, toStationId: string,
): Promise<BusRouteBetween[]> {
  return get<RawRouteBetween[]>('/api/bus/routes/between', {
    city, from: fromStationId, to: toStationId,
  }).then((raw) => raw.map((r) => ({
    routeUid: r.route_uid,
    routeName: r.route_name,
    direction: r.direction,
    destination: r.destination,
    boardSeq: r.board_seq,
    alightSeq: r.alight_seq,
    stopCount: r.stop_count,
    estimateSec: r.estimate_sec,
    stopStatus: r.stop_status,
  })))
}

// ---- Weather ------------------------------------------------------------

export function fetchWeather(lat: number, lng: number): Promise<WeatherData> {
  return get<{ hours: { time: string; temperature: number; precip_prob: number }[] }>(
    '/api/weather',
    { lat, lng },
  ).then((raw) => ({
    hours: raw.hours.map((h) => ({
      time: h.time,
      temperature: h.temperature,
      precipProb: h.precip_prob,
    })),
  }))
}
