import { useRef, useState } from 'react'
import { useRouteStore } from '../store/routeStore'
import { useGeolocation } from '../hooks/useGeolocation'
import type { RouteLeg } from '../types/route'
import { YouBikeLegCard } from './RouteManager/YouBikeLegCard'
import { TrainLegCard } from './RouteManager/TrainLegCard'
import { BusLegCard } from './RouteManager/BusLegCard'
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
      <div className="flex-1 flex items-center justify-center bg-paper">
        <button
          onClick={() => setCurrentView('home')}
          className="font-display italic text-vermillion text-xl hover:underline underline-offset-4"
        >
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
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-2xl mx-auto w-full px-5 py-6">
        {/* Folio — route title */}
        <div className="mb-6">
          <p className="eyebrow mb-1">Folio · 編輯</p>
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
              className="font-display font-bold text-ink leading-[0.95] tracking-tight bg-transparent w-full outline-none border-b-2 border-vermillion py-1"
              style={{ fontSize: 'clamp(28px, 6.5vw, 36px)', fontVariationSettings: "'opsz' 144, 'SOFT' 30" }}
            />
          ) : (
            <button
              onClick={() => { setEditingName(true); setNameInput(route.name) }}
              className="text-left group"
            >
              <h1 className="font-display font-bold text-ink leading-[0.95] tracking-tight group-hover:text-vermillion transition-colors"
                  style={{ fontSize: 'clamp(28px, 6.5vw, 36px)', fontVariationSettings: "'opsz' 144, 'SOFT' 30" }}>
                {route.name}
                <span className="font-mono text-[10px] uppercase tracking-widest text-ink-dim ml-3 align-middle group-hover:text-vermillion">
                  ✎ rename
                </span>
              </h1>
            </button>
          )}
          <div className="rule-hard mt-2" />
        </div>

        {/* Legs */}
        <div className="mb-3 flex items-baseline justify-between">
          <span className="eyebrow">Legs · 路段順序</span>
          <span className="font-mono text-[10px] tabular-nums text-ink-dim">
            {String(route.legs.length).padStart(2, '0')} 段
          </span>
        </div>

        <ol className="flex flex-col gap-3 mb-4">
          {route.legs.length === 0 && (
            <li className="bg-paper-deep border border-dashed border-rule-soft px-5 py-8 text-center">
              <p className="font-display italic text-ink text-2xl mb-1">尚未編入路段</p>
              <p className="text-sm text-ink-soft">從下方選單加入第一段。</p>
            </li>
          )}
          {route.legs.map((leg, idx) => (
            <li key={leg.id} className="flex gap-2 items-start animate-slide-in" style={{ animationDelay: `${idx * 50}ms` }}>
              {/* Numeral gutter */}
              <div className="flex flex-col items-center pt-3 w-7 shrink-0">
                <span className="font-display italic font-bold text-vermillion text-2xl leading-none">
                  {idx + 1}
                </span>
                {idx < route.legs.length - 1 && (
                  <span className="flex-1 w-px bg-rule-soft mt-2 mb-1 min-h-4" />
                )}
              </div>

              {/* Leg card */}
              <div className="flex-1 min-w-0">
                {leg.kind === 'youbike' && (
                  <YouBikeLegCard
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
                )}
                {leg.kind === 'train' && (
                  <TrainLegCard
                    leg={leg}
                    onUpdate={(l: RouteLeg) => updateLeg(route.id, l)}
                    onDelete={() => deleteLeg(route.id, leg.id)}
                    onMoveUp={() => moveLeg(route.id, leg.id, 'up')}
                    onMoveDown={() => moveLeg(route.id, leg.id, 'down')}
                    isFirst={idx === 0}
                    isLast={idx === route.legs.length - 1}
                  />
                )}
                {leg.kind === 'bus' && (
                  <BusLegCard
                    leg={leg}
                    userLocation={userLocation}
                    onUpdate={(l: RouteLeg) => updateLeg(route.id, l)}
                    onDelete={() => deleteLeg(route.id, leg.id)}
                    onMoveUp={() => moveLeg(route.id, leg.id, 'up')}
                    onMoveDown={() => moveLeg(route.id, leg.id, 'down')}
                    isFirst={idx === 0}
                    isLast={idx === route.legs.length - 1}
                  />
                )}
              </div>
            </li>
          ))}
        </ol>

        <AddLegMenu onAdd={(leg) => addLeg(route.id, leg)} />

        {/* Footer note */}
        <div className="mt-10 mb-2">
          <div className="rule-soft mb-2" />
          <p className="text-[10px] font-mono uppercase tracking-widest text-ink-dim">
            變更會自動儲存 · auto-saved
          </p>
        </div>
      </div>
    </div>
  )
}
