import { create } from 'zustand'
import { persist, type PersistOptions } from 'zustand/middleware'
import type { CommuteRoute, RouteLeg } from '../types/route'

interface Location {
  lat: number
  lng: number
}

/** Derive weather anchor from the first leg that has coordinates. */
function deriveWeatherCoords(
  legs: RouteLeg[],
): { weatherLat: number | null; weatherLng: number | null } {
  for (const leg of legs) {
    if (leg.kind === 'youbike' && leg.stationLat !== null && leg.stationLng !== null) {
      return { weatherLat: leg.stationLat, weatherLng: leg.stationLng }
    }
    if (leg.kind === 'bus' && leg.fromLat !== null && leg.fromLng !== null) {
      return { weatherLat: leg.fromLat, weatherLng: leg.fromLng }
    }
  }
  return { weatherLat: null, weatherLng: null }
}

interface RouteStore {
  // --- View navigation ---
  currentView: 'home' | 'edit'
  setCurrentView: (v: 'home' | 'edit') => void
  editingRouteId: string | null
  setEditingRoute: (id: string | null) => void

  // --- Runtime location (not persisted) ---
  userLocation: Location | null
  setUserLocation: (loc: Location | null) => void

  // --- Routes ---
  routes: CommuteRoute[]
  activeRouteId: string | null
  setActiveRoute: (id: string | null) => void

  addRoute: (name: string) => void
  deleteRoute: (id: string) => void
  renameRoute: (id: string, name: string) => void

  // --- Legs ---
  addLeg: (routeId: string, leg: RouteLeg) => void
  deleteLeg: (routeId: string, legId: string) => void
  updateLeg: (routeId: string, leg: RouteLeg) => void
  moveLeg: (routeId: string, legId: string, dir: 'up' | 'down') => void
}

export const useRouteStore = create<RouteStore>()(
  persist(
    (set) => ({
      currentView: 'home',
      setCurrentView: (currentView) => set({ currentView }),
      editingRouteId: null,
      setEditingRoute: (editingRouteId) => set({ editingRouteId }),

      userLocation: null,
      setUserLocation: (userLocation) => set({ userLocation }),

      routes: [],
      activeRouteId: null,
      setActiveRoute: (activeRouteId) => set({ activeRouteId }),

      addRoute: (name) =>
        set((s) => ({
          routes: [
            ...s.routes,
            {
              id: crypto.randomUUID(),
              name,
              legs: [],
              weatherLat: null,
              weatherLng: null,
            },
          ],
        })),

      deleteRoute: (id) =>
        set((s) => ({
          routes: s.routes.filter((r) => r.id !== id),
          activeRouteId: s.activeRouteId === id ? null : s.activeRouteId,
        })),

      renameRoute: (id, name) =>
        set((s) => ({
          routes: s.routes.map((r) => (r.id === id ? { ...r, name } : r)),
        })),

      addLeg: (routeId, leg) =>
        set((s) => ({
          routes: s.routes.map((r) => {
            if (r.id !== routeId) return r
            const legs = [...r.legs, leg]
            return { ...r, legs, ...deriveWeatherCoords(legs) }
          }),
        })),

      deleteLeg: (routeId, legId) =>
        set((s) => ({
          routes: s.routes.map((r) => {
            if (r.id !== routeId) return r
            const legs = r.legs.filter((l) => l.id !== legId)
            return { ...r, legs, ...deriveWeatherCoords(legs) }
          }),
        })),

      updateLeg: (routeId, leg) =>
        set((s) => ({
          routes: s.routes.map((r) => {
            if (r.id !== routeId) return r
            const legs = r.legs.map((l) => (l.id === leg.id ? leg : l))
            return { ...r, legs, ...deriveWeatherCoords(legs) }
          }),
        })),

      moveLeg: (routeId, legId, dir) =>
        set((s) => ({
          routes: s.routes.map((r) => {
            if (r.id !== routeId) return r
            const legs = [...r.legs]
            const idx = legs.findIndex((l) => l.id === legId)
            const swap = dir === 'up' ? idx - 1 : idx + 1
            if (swap < 0 || swap >= legs.length) return r
            ;[legs[idx], legs[swap]] = [legs[swap], legs[idx]]
            return { ...r, legs }
          }),
        })),
    }),
    {
      name: 'commute-routes',
      version: 2,
      partialize: (s) => ({ routes: s.routes, activeRouteId: s.activeRouteId }),
      // v1 → v2: bus leg schema switched from a single route (routeUid/routeName/
      // direction/destination) to a `routes` array. Carry any old single-route
      // selection forward as a one-element array; otherwise initialise empty.
      migrate: (persisted) => {
        const state = (persisted ?? {}) as { routes?: CommuteRoute[]; activeRouteId?: string | null }
        const routes: CommuteRoute[] = Array.isArray(state.routes)
          ? state.routes.map((r) => ({ ...r, legs: r.legs.map(migrateLeg) }))
          : []
        return { routes, activeRouteId: state.activeRouteId ?? null }
      },
    } satisfies PersistOptions<RouteStore, { routes: CommuteRoute[]; activeRouteId: string | null }>,
  ),
)

interface LegacyBusLeg {
  kind: 'bus'
  routeUid?: string | null
  routeName?: string | null
  direction?: number | null
  destination?: string | null
  routes?: unknown
  [key: string]: unknown
}

function migrateLeg(leg: RouteLeg | LegacyBusLeg): RouteLeg {
  if (leg.kind !== 'bus') return leg as RouteLeg
  const bus = leg as LegacyBusLeg
  if (Array.isArray(bus.routes)) return leg as RouteLeg
  const routes = bus.routeUid && bus.routeName
    ? [{
        routeUid: bus.routeUid,
        routeName: bus.routeName,
        direction: bus.direction ?? 0,
        destination: bus.destination ?? '',
      }]
    : []
  const { routeUid: _ru, routeName: _rn, direction: _d, destination: _de, ...rest } = bus
  return { ...rest, routes } as RouteLeg
}
