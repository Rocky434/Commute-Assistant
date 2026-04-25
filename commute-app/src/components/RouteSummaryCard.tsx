import { useState } from 'react'
import type { CommuteRoute, YouBikeLeg, TrainLeg } from '../types/route'
import { useRouteStore } from '../store/routeStore'
import { YouBikeLegSummary } from './YouBikeLegSummary'
import { TrainLegSummary } from './TrainLegSummary'

interface Props {
  route: CommuteRoute
}

export function RouteSummaryCard({ route }: Props) {
  const setCurrentView = useRouteStore((s) => s.setCurrentView)
  const setEditingRoute = useRouteStore((s) => s.setEditingRoute)
  const deleteRoute = useRouteStore((s) => s.deleteRoute)
  const [expanded, setExpanded] = useState(false)

  function openEdit() {
    setEditingRoute(route.id)
    setCurrentView('edit')
  }

  const hasLegs = route.legs.length > 0

  return (
    <div className="bg-surface-800 border border-surface-600 rounded-xl overflow-hidden">
      {/* Header */}
      <button
        onClick={() => hasLegs && setExpanded((v) => !v)}
        className={`w-full flex items-center gap-3 px-4 py-3 text-left ${hasLegs ? 'hover:bg-surface-700' : ''} transition-colors`}
      >
        <span className={`text-sm text-gray-500 transition-transform ${expanded ? 'rotate-90' : ''}`}>▶</span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-100 truncate">{route.name}</p>
          <p className="text-xs text-gray-500">
            {route.legs.length === 0
              ? '尚未設定路段'
              : route.legs.map((l) => (l.kind === 'youbike' ? '🚲' : '🚆')).join(' → ')}
          </p>
        </div>
        <div className="flex gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={openEdit}
            className="text-xs bg-accent-cyan/15 text-accent-cyan px-3 py-1 rounded-full hover:bg-accent-cyan/25 transition-colors"
          >
            編輯
          </button>
          <button
            onClick={() => deleteRoute(route.id)}
            className="text-xs text-gray-600 hover:text-accent-red px-2 py-1 transition-colors"
          >
            刪除
          </button>
        </div>
      </button>

      {/* Expanded summary */}
      {expanded && hasLegs && (
        <div className="border-t border-surface-600 divide-y divide-surface-600">
          {route.legs.map((leg) =>
            leg.kind === 'youbike' ? (
              <YouBikeLegSummary key={leg.id} leg={leg as YouBikeLeg} />
            ) : (
              <TrainLegSummary key={leg.id} leg={leg as TrainLeg} />
            ),
          )}
        </div>
      )}
    </div>
  )
}
