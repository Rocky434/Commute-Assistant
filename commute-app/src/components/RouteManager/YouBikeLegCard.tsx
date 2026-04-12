import { useState } from 'react'
import type { YouBikeLeg } from '../../types/route'
import type { YoubikeStation } from '../../types/youbike'
import { StationPicker } from './StationPicker'

interface Props {
  routeId: string
  leg: YouBikeLeg
  onUpdate: (leg: YouBikeLeg) => void
  onDelete: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  isFirst: boolean
  isLast: boolean
}

export function YouBikeLegCard({
  leg, onUpdate, onDelete, onMoveUp, onMoveDown, isFirst, isLast,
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
    <div className="bg-green-50 border border-green-200 rounded-lg p-3 flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <span className="text-green-600 text-lg">🚲</span>
        <span className="text-sm font-medium text-green-800 flex-1">YouBike 站</span>
        <button
          onClick={toggleMode}
          className={`text-xs px-2 py-0.5 rounded-full border ${
            leg.legMode === 'rent'
              ? 'border-green-400 text-green-700 bg-green-100'
              : 'border-blue-400 text-blue-700 bg-blue-100'
          }`}
        >
          {leg.legMode === 'rent' ? '借車' : '還車'}
        </button>
        <div className="flex gap-1">
          {!isFirst && (
            <button onClick={onMoveUp} className="text-gray-400 hover:text-gray-600 px-1" title="上移">↑</button>
          )}
          {!isLast && (
            <button onClick={onMoveDown} className="text-gray-400 hover:text-gray-600 px-1" title="下移">↓</button>
          )}
          <button onClick={onDelete} className="text-red-400 hover:text-red-600 px-1" title="刪除">×</button>
        </div>
      </div>

      <button
        onClick={() => setPicking(true)}
        className="w-full text-left border border-dashed border-green-300 rounded px-3 py-2 text-sm text-gray-600 hover:bg-green-100"
      >
        {leg.stationName ? (
          <span className="text-gray-800">{leg.stationName}</span>
        ) : (
          <span className="text-gray-400">點擊選擇站點…</span>
        )}
      </button>

      {picking && (
        <StationPicker
          legMode={leg.legMode}
          onSelect={handleSelect}
          onClose={() => setPicking(false)}
        />
      )}
    </div>
  )
}
