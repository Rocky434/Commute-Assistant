import { useRef, useState } from 'react'
import { useRouteStore } from '../store/routeStore'
import { useGeolocation } from '../hooks/useGeolocation'
import type { RouteLeg } from '../types/route'
import { YouBikeLegCard } from './RouteManager/YouBikeLegCard'
import { TrainLegCard } from './RouteManager/TrainLegCard'
import { AddLegMenu } from './RouteManager/AddLegMenu'

export function RouteEditPage() {
  const routes = useRouteStore((s) => s.routes)
  const editingRouteId = useRouteStore((s) => s.editingRouteId)
  const renameRoute = useRouteStore((s) => s.renameRoute)
  const addLeg = useRouteStore((s) => s.addLeg)
  const deleteLeg = useRouteStore((s) => s.deleteLeg)
  const updateLeg = useRouteStore((s) => s.updateLeg)
  const moveLeg = useRouteStore((s) => s.moveLeg)
  const setCurrentView = useRouteStore((s) => s.setCurrentView)
  const { location: userLocation } = useGeolocation()

  const route = routes.find((r) => r.id === editingRouteId) ?? null

  const [editingName, setEditingName] = useState(false)
  const [nameInput, setNameInput] = useState(route?.name ?? '')
  const inputRef = useRef<HTMLInputElement>(null)

  if (!route) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-500">
        <button onClick={() => setCurrentView('home')} className="text-accent-cyan hover:underline">
          ← 回首頁
        </button>
      </div>
    )
  }

  function commitRename() {
    const trimmed = nameInput.trim()
    if (trimmed && trimmed !== route!.name) renameRoute(route!.id, trimmed)
    else setNameInput(route!.name)
    setEditingName(false)
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 max-w-2xl mx-auto w-full">
      {/* Route name */}
      <div className="mb-4">
        {editingName ? (
          <input
            ref={inputRef}
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            onBlur={commitRename}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitRename()
              if (e.key === 'Escape') { setNameInput(route.name); setEditingName(false) }
            }}
            autoFocus
            className="text-lg font-bold border-b-2 border-accent-cyan outline-none bg-transparent w-full text-gray-100"
          />
        ) : (
          <button
            onClick={() => { setEditingName(true); setNameInput(route.name) }}
            className="text-lg font-bold text-gray-100 hover:text-accent-cyan transition-colors"
          >
            {route.name}
            <span className="text-xs text-gray-600 ml-2 font-normal">點擊改名</span>
          </button>
        )}
      </div>

      {/* Legs */}
      <div className="flex flex-col gap-3">
        {route.legs.length === 0 && (
          <p className="text-sm text-gray-600 text-center py-6">尚未新增路段，請在下方新增</p>
        )}
        {route.legs.map((leg, idx) =>
          leg.kind === 'youbike' ? (
            <YouBikeLegCard
              key={leg.id}
              routeId={route.id}
              leg={leg}
              userLocation={userLocation}
              onUpdate={(l) => updateLeg(route.id, l)}
              onDelete={() => deleteLeg(route.id, leg.id)}
              onMoveUp={() => moveLeg(route.id, leg.id, 'up')}
              onMoveDown={() => moveLeg(route.id, leg.id, 'down')}
              isFirst={idx === 0}
              isLast={idx === route.legs.length - 1}
            />
          ) : (
            <TrainLegCard
              key={leg.id}
              leg={leg as import('../types/route').TrainLeg}
              onUpdate={(l: RouteLeg) => updateLeg(route.id, l)}
              onDelete={() => deleteLeg(route.id, leg.id)}
              onMoveUp={() => moveLeg(route.id, leg.id, 'up')}
              onMoveDown={() => moveLeg(route.id, leg.id, 'down')}
              isFirst={idx === 0}
              isLast={idx === route.legs.length - 1}
            />
          ),
        )}
        <AddLegMenu onAdd={(leg) => addLeg(route.id, leg)} />
      </div>
    </div>
  )
}
