import { useState } from 'react'
import type { YouBikeLeg } from '../../types/route'
import type { YoubikeStation } from '../../types/youbike'
import { StationPicker } from './StationPicker'

interface Props {
  routeId: string
  leg: YouBikeLeg
  userLocation?: { lat: number; lng: number } | null
  onUpdate: (leg: YouBikeLeg) => void
  onDelete: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  isFirst: boolean
  isLast: boolean
}

export function YouBikeLegCard({
  leg, userLocation, onUpdate, onDelete, onMoveUp, onMoveDown, isFirst, isLast,
}: Props) {
  const [picking, setPicking] = useState(false)

  function handleSelect(station: YoubikeStation) {
    onUpdate({
      ...leg,
      stationId: station.id,
      stationName: station.name,
      stationLat: station.lat,
      stationLng: station.lng,
    })
  }

  function toggleMode() {
    onUpdate({ ...leg, legMode: leg.legMode === 'rent' ? 'return' : 'rent' })
  }

  const isRent = leg.legMode === 'rent'

  return (
    <div className="bg-paper-deep border border-rule shadow-card overflow-hidden">
      {/* Header strip */}
      <div className="flex items-center gap-2 bg-pine text-paper px-3 py-1.5">
        <span className="font-display italic font-bold text-lg leading-none">{isRent ? '借' : '還'}</span>
        <span className="font-mono text-[10px] uppercase tracking-widest flex-1">YouBike</span>
        <button
          onClick={toggleMode}
          className="font-mono text-[10px] uppercase tracking-widest px-2 py-0.5 border border-paper/40 hover:bg-paper hover:text-pine-deep transition-colors"
        >
          切換 → {isRent ? '還車' : '借車'}
        </button>
        <LegControls
          isFirst={isFirst}
          isLast={isLast}
          onMoveUp={onMoveUp}
          onMoveDown={onMoveDown}
          onDelete={onDelete}
          tone="paper"
        />
      </div>

      {/* Station picker */}
      <button
        onClick={() => setPicking(true)}
        className="w-full text-left px-4 py-3 hover:bg-paper transition-colors group"
      >
        <p className="eyebrow mb-1">{isRent ? '借車站點' : '還車站點'}</p>
        {leg.stationName ? (
          <p className="font-display font-semibold text-ink text-lg leading-tight"
             style={{ fontVariationSettings: "'opsz' 144" }}>
            {leg.stationName}
            <span className="ml-2 font-mono text-[10px] uppercase tracking-widest text-pine group-hover:text-vermillion">
              ✎ change
            </span>
          </p>
        ) : (
          <p className="font-display italic text-ink-dim text-lg group-hover:text-vermillion">
            點擊選擇 YouBike 站點 →
          </p>
        )}
      </button>

      {picking && (
        <StationPicker
          legMode={leg.legMode}
          userLocation={userLocation}
          onSelect={handleSelect}
          onClose={() => setPicking(false)}
        />
      )}
    </div>
  )
}

interface LegControlsProps {
  isFirst: boolean
  isLast: boolean
  onMoveUp: () => void
  onMoveDown: () => void
  onDelete: () => void
  tone: 'paper' | 'ink'
}

function LegControls({ isFirst, isLast, onMoveUp, onMoveDown, onDelete, tone }: LegControlsProps) {
  const cls = tone === 'paper'
    ? 'text-paper/60 hover:text-paper'
    : 'text-ink-dim hover:text-ink'
  const delCls = tone === 'paper'
    ? 'text-paper/60 hover:text-paper hover:bg-vermillion-deep'
    : 'text-ink-dim hover:text-vermillion'
  return (
    <div className="flex items-center gap-0.5">
      {!isFirst && (
        <button onClick={onMoveUp} className={`px-1.5 py-0.5 transition-colors ${cls}`} title="上移">↑</button>
      )}
      {!isLast && (
        <button onClick={onMoveDown} className={`px-1.5 py-0.5 transition-colors ${cls}`} title="下移">↓</button>
      )}
      <button onClick={onDelete} className={`px-1.5 py-0.5 transition-colors ${delCls}`} title="刪除">✕</button>
    </div>
  )
}
