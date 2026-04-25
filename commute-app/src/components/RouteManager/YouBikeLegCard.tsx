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

  return (
    <div className="bg-accent-green/5 border border-accent-green/20 rounded-lg p-3 flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <span className="text-accent-green text-lg">🚲</span>
        <span className="text-sm font-medium text-accent-green flex-1">YouBike 站</span>
        <button
          onClick={toggleMode}
          className={`text-xs px-2 py-0.5 rounded-full border transition-colors ${
            leg.legMode === 'rent'
              ? 'border-accent-green/40 text-accent-green bg-accent-green/10'
              : 'border-accent-cyan/40 text-accent-cyan bg-accent-cyan/10'
          }`}
        >
          {leg.legMode === 'rent' ? '借車' : '還車'}
        </button>
        <div className="flex gap-1">
          {!isFirst && (
            <button onClick={onMoveUp} className="text-gray-600 hover:text-gray-300 px-1 transition-colors" title="上移">↑</button>
          )}
          {!isLast && (
            <button onClick={onMoveDown} className="text-gray-600 hover:text-gray-300 px-1 transition-colors" title="下移">↓</button>
          )}
          <button onClick={onDelete} className="text-gray-600 hover:text-accent-red px-1 transition-colors" title="刪除">×</button>
        </div>
      </div>

      <button
        onClick={() => setPicking(true)}
        className="w-full text-left border border-dashed border-accent-green/30 rounded px-3 py-2 text-sm hover:bg-accent-green/5 transition-colors"
      >
        {leg.stationName ? (
          <span className="text-gray-200">{leg.stationName}</span>
        ) : (
          <span className="text-gray-600">點擊選擇站點…</span>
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
