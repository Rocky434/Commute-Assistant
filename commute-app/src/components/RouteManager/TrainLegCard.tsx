import { useState } from 'react'
import type { TrainLeg } from '../../types/route'
import type { TrainStation } from '../../types/train'
import { useNearestTrainStation } from '../../hooks/useNearestTrainStation'
import { useGeolocation } from '../../hooks/useGeolocation'
import { TrainStationPickerModal } from './TrainStationPickerModal'

type Direction = 'northbound' | 'southbound'

interface Props {
  leg: TrainLeg
  onUpdate: (leg: TrainLeg) => void
  onDelete: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  isFirst: boolean
  isLast: boolean
}

export function TrainLegCard({ leg, onUpdate, onDelete, onMoveUp, onMoveDown, isFirst, isLast }: Props) {
  const { location } = useGeolocation()
  const { station: nearbyStation } = useNearestTrainStation(location?.lat ?? null, location?.lng ?? null)

  const [direction, setDirection] = useState<Direction>('southbound')
  const [pickingFrom, setPickingFrom] = useState(false)
  const [pickingTo, setPickingTo] = useState(false)

  function setFrom(s: TrainStation) {
    // Clear destination when departure changes
    onUpdate({ ...leg, fromStationId: s.id, fromStationName: s.name, toStationId: null, toStationName: null })
  }

  function setTo(s: TrainStation) {
    onUpdate({ ...leg, toStationId: s.id, toStationName: s.name })
  }

  function switchDirection(d: Direction) {
    setDirection(d)
    // Clear destination since direction changed
    onUpdate({ ...leg, toStationId: null, toStationName: null })
  }

  return (
    <>
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex flex-col gap-3">
        {/* Header */}
        <div className="flex items-center gap-2">
          <span className="text-blue-600 text-lg">🚆</span>
          <span className="text-sm font-medium text-blue-800 flex-1">台鐵</span>

          {/* Direction toggle */}
          <div className="flex rounded border border-blue-300 overflow-hidden text-xs">
            <button
              onClick={() => switchDirection('northbound')}
              className={`px-2 py-1 ${direction === 'northbound' ? 'bg-blue-500 text-white' : 'bg-white text-blue-600'}`}
            >
              北上
            </button>
            <button
              onClick={() => switchDirection('southbound')}
              className={`px-2 py-1 ${direction === 'southbound' ? 'bg-blue-500 text-white' : 'bg-white text-blue-600'}`}
            >
              南下
            </button>
          </div>

          <div className="flex gap-1">
            {!isFirst && <button onClick={onMoveUp} className="text-gray-400 hover:text-gray-600 px-1">↑</button>}
            {!isLast && <button onClick={onMoveDown} className="text-gray-400 hover:text-gray-600 px-1">↓</button>}
            <button onClick={onDelete} className="text-red-400 hover:text-red-600 px-1">×</button>
          </div>
        </div>

        {/* Station selectors */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-xs text-gray-500 mb-1 block">出發站</label>
            <button
              onClick={() => setPickingFrom(true)}
              className="w-full text-left border rounded px-3 py-1.5 text-sm bg-white hover:border-blue-400 truncate"
            >
              {leg.fromStationName
                ? <span className="text-gray-800">{leg.fromStationName}</span>
                : <span className="text-gray-400">選擇出發站…</span>}
            </button>
          </div>
          <div>
            <label className="text-xs text-gray-500 mb-1 block">
              抵達站（{direction === 'northbound' ? '北上' : '南下'}）
            </label>
            <button
              onClick={() => leg.fromStationId ? setPickingTo(true) : setPickingFrom(true)}
              className={`w-full text-left border rounded px-3 py-1.5 text-sm bg-white truncate ${
                leg.fromStationId ? 'hover:border-blue-400' : 'opacity-50 cursor-not-allowed'
              }`}
            >
              {leg.toStationName
                ? <span className="text-gray-800">{leg.toStationName}</span>
                : <span className="text-gray-400">{leg.fromStationId ? '選擇抵達站…' : '請先選出發站'}</span>}
            </button>
          </div>
        </div>
      </div>

      {/* Departure picker modal */}
      {pickingFrom && (
        <TrainStationPickerModal
          title="選擇出發站"
          nearbyStation={nearbyStation}
          onSelect={setFrom}
          onClose={() => setPickingFrom(false)}
        />
      )}

      {/* Arrival picker modal */}
      {pickingTo && (
        <TrainStationPickerModal
          title={`選擇抵達站（${direction === 'northbound' ? '北上' : '南下'}）`}
          fromStationId={leg.fromStationId}
          direction={direction}
          nearbyStation={null}
          onSelect={setTo}
          onClose={() => setPickingTo(false)}
        />
      )}
    </>
  )
}
