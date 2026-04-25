import { useState } from 'react'
import type { RouteLeg } from '../../types/route'

interface Props {
  onAdd: (leg: RouteLeg) => void
}

export function AddLegMenu({ onAdd }: Props) {
  const [open, setOpen] = useState(false)

  function addYoubike() {
    onAdd({
      kind: 'youbike',
      id: crypto.randomUUID(),
      stationId: null,
      stationName: null,
      stationLat: null,
      stationLng: null,
      legMode: 'rent',
    })
    setOpen(false)
  }

  function addTrain() {
    onAdd({
      kind: 'train',
      id: crypto.randomUUID(),
      fromStationId: null,
      fromStationName: null,
      toStationId: null,
      toStationName: null,
    })
    setOpen(false)
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full border-2 border-dashed border-surface-600 rounded-lg py-2 text-sm text-gray-500 hover:border-gray-500 hover:text-gray-300 transition-colors"
      >
        + 新增路段
      </button>
      {open && (
        <div className="absolute left-0 mt-1 w-44 bg-surface-700 border border-surface-600 rounded-lg shadow-lg z-20 overflow-hidden">
          <button
            onClick={addYoubike}
            className="w-full text-left px-4 py-2.5 text-sm text-gray-200 hover:bg-surface-600 flex items-center gap-2 transition-colors"
          >
            <span>🚲</span> YouBike 站
          </button>
          <button
            onClick={addTrain}
            className="w-full text-left px-4 py-2.5 text-sm text-gray-200 hover:bg-surface-600 flex items-center gap-2 border-t border-surface-600 transition-colors"
          >
            <span>🚆</span> 台鐵
          </button>
        </div>
      )}
    </div>
  )
}
