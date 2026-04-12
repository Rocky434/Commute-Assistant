import { useRef, useState } from 'react'
import type { CommuteRoute, RouteLeg } from '../../types/route'
import { useRouteStore } from '../../store/routeStore'
import { AddLegMenu } from './AddLegMenu'
import { YouBikeLegCard } from './YouBikeLegCard'
import { TrainLegCard } from './TrainLegCard'

interface Props {
  route: CommuteRoute
}

export function RouteCard({ route }: Props) {
  const renameRoute = useRouteStore((s) => s.renameRoute)
  const deleteRoute = useRouteStore((s) => s.deleteRoute)
  const addLeg = useRouteStore((s) => s.addLeg)
  const deleteLeg = useRouteStore((s) => s.deleteLeg)
  const updateLeg = useRouteStore((s) => s.updateLeg)
  const moveLeg = useRouteStore((s) => s.moveLeg)
  const setActiveRoute = useRouteStore((s) => s.setActiveRoute)
  const setCurrentView = useRouteStore((s) => s.setCurrentView)

  const [editing, setEditing] = useState(false)
  const [nameInput, setNameInput] = useState(route.name)
  const inputRef = useRef<HTMLInputElement>(null)

  function commitRename() {
    const trimmed = nameInput.trim()
    if (trimmed && trimmed !== route.name) renameRoute(route.id, trimmed)
    else setNameInput(route.name)
    setEditing(false)
  }

  function openDashboard() {
    setActiveRoute(route.id)
    setCurrentView('dashboard')
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm">
      {/* Card header */}
      <div className="flex items-center gap-2 px-4 py-3 bg-gray-50 border-b rounded-t-xl">
        {editing ? (
          <input
            ref={inputRef}
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            onBlur={commitRename}
            onKeyDown={(e) => { if (e.key === 'Enter') commitRename(); if (e.key === 'Escape') { setNameInput(route.name); setEditing(false) } }}
            autoFocus
            className="flex-1 border-b border-blue-400 outline-none bg-transparent text-sm font-semibold"
          />
        ) : (
          <button
            onClick={() => { setEditing(true); setTimeout(() => inputRef.current?.select(), 0) }}
            className="flex-1 text-left text-sm font-semibold text-gray-800 hover:text-blue-600"
          >
            {route.name}
          </button>
        )}
        <button
          onClick={openDashboard}
          className="text-xs bg-blue-500 text-white px-3 py-1 rounded-full hover:bg-blue-600"
        >
          查看
        </button>
        <button
          onClick={() => deleteRoute(route.id)}
          className="text-xs text-red-400 hover:text-red-600 px-1"
          title="刪除路線"
        >
          刪除
        </button>
      </div>

      {/* Legs */}
      <div className="p-4 flex flex-col gap-3">
        {route.legs.length === 0 && (
          <p className="text-sm text-gray-400 text-center py-2">尚未新增路段</p>
        )}
        {route.legs.map((leg, idx) =>
          leg.kind === 'youbike' ? (
            <YouBikeLegCard
              key={leg.id}
              routeId={route.id}
              leg={leg}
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
              leg={leg as import('../../types/route').TrainLeg}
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
