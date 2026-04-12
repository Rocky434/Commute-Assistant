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
        className="w-full border-2 border-dashed border-gray-300 rounded-lg py-2 text-sm text-gray-500 hover:border-gray-400 hover:text-gray-700"
      >
        + 新增路段
      </button>
      {open && (
        <div className="absolute left-0 mt-1 w-44 bg-white border rounded-lg shadow-lg z-20 overflow-hidden">
          <button
            onClick={addYoubike}
            className="w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 flex items-center gap-2"
          >
            <span>🚲</span> YouBike 站
          </button>
          <button
            onClick={addTrain}
            className="w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 flex items-center gap-2 border-t"
          >
            <span>🚆</span> 台鐵
          </button>
        </div>
      )}
    </div>
  )
}
