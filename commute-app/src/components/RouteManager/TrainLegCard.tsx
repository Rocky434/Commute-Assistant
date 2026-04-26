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
    onUpdate({ ...leg, fromStationId: s.id, fromStationName: s.name, toStationId: null, toStationName: null })
  }

  function setTo(s: TrainStation) {
    onUpdate({ ...leg, toStationId: s.id, toStationName: s.name })
  }

  function switchDirection(d: Direction) {
    setDirection(d)
    onUpdate({ ...leg, toStationId: null, toStationName: null })
  }

  return (
    <>
      <div className="bg-paper-deep border border-rule shadow-card overflow-hidden">
        {/* Header strip */}
        <div className="flex items-center gap-2 bg-cobalt text-paper px-3 py-1.5">
          <span className="font-display italic font-bold text-lg leading-none">鐵</span>
          <span className="font-mono text-[10px] uppercase tracking-widest flex-1">TRA · 台鐵</span>

          <div className="flex border border-paper/40 overflow-hidden font-mono text-[10px] uppercase tracking-widest">
            <button
              onClick={() => switchDirection('northbound')}
              className={`px-2 py-0.5 transition-colors ${
                direction === 'northbound' ? 'bg-paper text-cobalt-deep' : 'text-paper hover:bg-paper/15'
              }`}
            >
              北上 N
            </button>
            <button
              onClick={() => switchDirection('southbound')}
              className={`px-2 py-0.5 transition-colors border-l border-paper/40 ${
                direction === 'southbound' ? 'bg-paper text-cobalt-deep' : 'text-paper hover:bg-paper/15'
              }`}
            >
              南下 S
            </button>
          </div>

          <div className="flex items-center gap-0.5 ml-1">
            {!isFirst && (
              <button onClick={onMoveUp} className="px-1.5 py-0.5 text-paper/60 hover:text-paper transition-colors" title="上移">↑</button>
            )}
            {!isLast && (
              <button onClick={onMoveDown} className="px-1.5 py-0.5 text-paper/60 hover:text-paper transition-colors" title="下移">↓</button>
            )}
            <button onClick={onDelete} className="px-1.5 py-0.5 text-paper/60 hover:text-paper hover:bg-vermillion-deep transition-colors" title="刪除">✕</button>
          </div>
        </div>

        {/* Station selectors — twin slots */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-stretch">
          <button
            onClick={() => setPickingFrom(true)}
            className="px-4 py-3 text-left hover:bg-paper transition-colors group"
          >
            <p className="eyebrow mb-1">From · 出發</p>
            {leg.fromStationName ? (
              <p className="font-display font-semibold text-ink text-lg leading-tight truncate"
                 style={{ fontVariationSettings: "'opsz' 144" }}>
                {leg.fromStationName}
              </p>
            ) : (
              <p className="font-display italic text-ink-dim text-lg group-hover:text-vermillion">
                選擇出發站 →
              </p>
            )}
          </button>

          {/* Center divider with arrow */}
          <div className="flex flex-col items-center justify-center px-2 border-x border-rule-soft bg-paper/40">
            <span className="font-display italic text-vermillion text-2xl leading-none">→</span>
            <span className="font-mono text-[8px] uppercase tracking-widest text-ink-dim mt-0.5">
              {direction === 'northbound' ? 'N' : 'S'}
            </span>
          </div>

          <button
            onClick={() => leg.fromStationId ? setPickingTo(true) : setPickingFrom(true)}
            className={`px-4 py-3 text-left transition-colors group ${
              leg.fromStationId ? 'hover:bg-paper' : 'opacity-60 cursor-not-allowed'
            }`}
          >
            <p className="eyebrow mb-1">To · 抵達</p>
            {leg.toStationName ? (
              <p className="font-display font-semibold text-ink text-lg leading-tight truncate"
                 style={{ fontVariationSettings: "'opsz' 144" }}>
                {leg.toStationName}
              </p>
            ) : (
              <p className="font-display italic text-ink-dim text-lg group-hover:text-vermillion">
                {leg.fromStationId ? '選擇抵達站 →' : '請先選出發站'}
              </p>
            )}
          </button>
        </div>
      </div>

      {pickingFrom && (
        <TrainStationPickerModal
          title="選擇出發站"
          nearbyStation={nearbyStation}
          onSelect={setFrom}
          onClose={() => setPickingFrom(false)}
        />
      )}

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
