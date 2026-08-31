import { useState } from 'react'
import type { CommuteRoute, YouBikeLeg, TrainLeg, BusLeg, RouteLeg } from '../types/route'
import { useRouteStore } from '../store/routeStore'
import { YouBikeLegSummary } from './YouBikeLegSummary'
import { TrainLegSummary } from './TrainLegSummary'
import { BusLegSummary } from './BusLegSummary'

interface Props {
  route: CommuteRoute
  index: number
}

export function RouteSummaryCard({ route, index }: Props) {
  const setCurrentView = useRouteStore((s) => s.setCurrentView)
  const setEditingRoute = useRouteStore((s) => s.setEditingRoute)
  const deleteRoute = useRouteStore((s) => s.deleteRoute)
  const [expanded, setExpanded] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  function openEdit() {
    setEditingRoute(route.id)
    setCurrentView('edit')
  }

  const hasLegs = route.legs.length > 0
  const youbikeCount = route.legs.filter((l) => l.kind === 'youbike').length
  const trainCount = route.legs.filter((l) => l.kind === 'train').length
  const busCount = route.legs.filter((l) => l.kind === 'bus').length

  return (
    <article className="bg-paper-deep border border-rule shadow-card relative">
      {/* Top index strip — like a ticket header */}
      <div className="flex items-center gap-3 px-4 py-1.5 bg-ink text-paper">
        <span className="font-mono text-[10px] uppercase tracking-widest opacity-70">
          Route № {String(index + 1).padStart(2, '0')}
        </span>
        <span className="flex-1 h-px bg-paper/15" />
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest">
          {youbikeCount > 0 && (
            <span className="flex items-center gap-1 text-paper">
              <span className="text-pine">●</span>
              {youbikeCount}× bike
            </span>
          )}
          {trainCount > 0 && (
            <span className="flex items-center gap-1 text-paper">
              <span className="text-cobalt">●</span>
              {trainCount}× rail
            </span>
          )}
          {busCount > 0 && (
            <span className="flex items-center gap-1 text-paper">
              <span className="text-marigold">●</span>
              {busCount}× bus
            </span>
          )}
          {!hasLegs && <span className="opacity-60">empty</span>}
        </div>
      </div>

      {/* Body */}
      <div className="flex items-stretch">
        <button
          onClick={() => hasLegs && setExpanded((v) => !v)}
          className="flex-1 text-left px-4 py-4 group min-w-0"
        >
          {/* Route title */}
          <h3 className="font-display font-bold text-ink leading-[0.95] tracking-tight"
              style={{ fontSize: 'clamp(22px, 5.4vw, 28px)', fontVariationSettings: "'opsz' 144, 'SOFT' 30" }}>
            {route.name}
          </h3>

          {/* Leg ticker preview */}
          {hasLegs ? (
            <div className="mt-2.5 flex items-center gap-1.5 flex-wrap text-[12px] font-mono">
              {route.legs.map((l, i) => (
                <span key={l.id} className="flex items-center gap-1.5">
                  <LegChip leg={l} />
                  {i < route.legs.length - 1 && (
                    <span className="text-ink-ghost">→</span>
                  )}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-1.5 text-[12px] font-mono uppercase tracking-widest text-ink-dim italic">
              尚未設定路段
            </p>
          )}

          {hasLegs && (
            <p className="mt-2 text-[10px] font-mono uppercase tracking-widest text-ink-dim flex items-center gap-1.5">
              <span className={`transition-transform ${expanded ? 'rotate-90' : ''}`}>▸</span>
              {expanded ? '收合即時資訊' : '查看即時資訊'}
            </p>
          )}
        </button>

        {/* Perforated edge with action stub */}
        <div className="perf-edge w-2 shrink-0" />

        <div className="flex flex-col items-stretch border-l border-rule-soft shrink-0 w-20">
          <button
            onClick={openEdit}
            className="flex-1 px-4 py-3 text-[10px] font-mono uppercase tracking-widest text-ink hover:bg-ink hover:text-paper transition-colors"
            title="編輯"
          >
            Edit ›
          </button>
          <div className="rule-soft" />
          {!confirmDelete ? (
            <button
              onClick={() => setConfirmDelete(true)}
              className="px-4 py-2 text-[10px] font-mono uppercase tracking-widest text-ink-dim hover:text-vermillion transition-colors"
              title="刪除"
            >
              Drop
            </button>
          ) : (
            <div className="flex flex-col">
              <button
                onClick={() => deleteRoute(route.id)}
                className="px-4 py-1.5 text-[10px] font-mono uppercase tracking-widest text-paper bg-vermillion hover:bg-vermillion-deep transition-colors"
              >
                Confirm
              </button>
              <button
                onClick={() => setConfirmDelete(false)}
                className="px-4 py-1 text-[10px] font-mono text-ink-dim hover:text-ink transition-colors"
              >
                cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Expanded live data */}
      {expanded && hasLegs && (
        <div className="border-t border-rule-soft animate-slide-in">
          {route.legs.map((leg, i) => (
            <div key={leg.id} className={i > 0 ? 'border-t border-rule-soft' : ''}>
              {leg.kind === 'youbike' && <YouBikeLegSummary leg={leg} />}
              {leg.kind === 'train' && <TrainLegSummary leg={leg} />}
              {leg.kind === 'bus' && <BusLegSummary leg={leg} />}
            </div>
          ))}
        </div>
      )}
    </article>
  )
}

function LegChip({ leg }: { leg: RouteLeg }) {
  if (leg.kind === 'youbike') {
    const yb = leg as YouBikeLeg
    return (
      <span className="inline-flex items-center gap-1 text-pine">
        <span className="font-display italic">{yb.legMode === 'rent' ? '借' : '還'}</span>
        <span className="text-ink truncate max-w-[8rem]">
          {yb.stationName ?? '—'}
        </span>
      </span>
    )
  }
  if (leg.kind === 'train') {
    const tr = leg as TrainLeg
    return (
      <span className="inline-flex items-center gap-1 text-cobalt">
        <span className="font-display italic">鐵</span>
        <span className="text-ink truncate max-w-[8rem]">
          {tr.fromStationName ? `${tr.fromStationName}→${tr.toStationName ?? '?'}` : '—'}
        </span>
      </span>
    )
  }
  const bs = leg as BusLeg
  const label = bs.fromStationName
    ? `${bs.fromStationName}→${bs.toStationName ?? '?'}`
    : '—'
  return (
    <span className="inline-flex items-center gap-1 text-marigold-deep">
      <span className="font-display italic">公</span>
      <span className="text-ink truncate max-w-[10rem]">{label}</span>
      {(bs.routes ?? []).length > 0 && (
        <span className="text-ink-dim">·{(bs.routes ?? []).length}</span>
      )}
    </span>
  )
}
