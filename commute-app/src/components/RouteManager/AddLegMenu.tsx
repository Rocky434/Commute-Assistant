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

  function addBus() {
    onAdd({
      kind: 'bus',
      id: crypto.randomUUID(),
      city: null,
      cityName: null,
      fromStationId: null,
      fromStationName: null,
      fromLat: null,
      fromLng: null,
      toStationId: null,
      toStationName: null,
      toLat: null,
      toLng: null,
      routes: [],
    })
    setOpen(false)
  }

  return (
    <div className="ml-9">
      {!open ? (
        <button
          onClick={() => setOpen(true)}
          className="w-full border border-dashed border-rule-soft hover:border-vermillion text-ink-dim hover:text-vermillion py-3 group transition-colors"
        >
          <span className="font-display italic text-lg mr-2">+</span>
          <span className="font-mono text-[11px] uppercase tracking-widest">Append leg · 新增路段</span>
        </button>
      ) : (
        <div className="border border-rule shadow-card bg-paper-deep animate-slide-in">
          <div className="px-3 py-1.5 bg-ink text-paper text-[10px] font-mono uppercase tracking-widest flex items-center justify-between">
            <span>Choose mode</span>
            <button onClick={() => setOpen(false)} className="hover:text-vermillion transition-colors">✕</button>
          </div>
          <div className="grid grid-cols-3 divide-x divide-rule-soft">
            <button
              onClick={addYoubike}
              className="px-3 py-4 text-left hover:bg-pine hover:text-paper transition-colors group"
            >
              <span className="font-display italic font-bold text-pine group-hover:text-paper text-3xl leading-none">借</span>
              <p className="mt-1.5 font-display font-semibold text-ink group-hover:text-paper text-base">YouBike</p>
              <p className="text-[10px] font-mono uppercase tracking-widest text-ink-dim group-hover:text-paper/80">borrow / return</p>
            </button>
            <button
              onClick={addTrain}
              className="px-3 py-4 text-left hover:bg-cobalt hover:text-paper transition-colors group"
            >
              <span className="font-display italic font-bold text-cobalt group-hover:text-paper text-3xl leading-none">鐵</span>
              <p className="mt-1.5 font-display font-semibold text-ink group-hover:text-paper text-base">台鐵</p>
              <p className="text-[10px] font-mono uppercase tracking-widest text-ink-dim group-hover:text-paper/80">tra · timetable</p>
            </button>
            <button
              onClick={addBus}
              className="px-3 py-4 text-left hover:bg-marigold hover:text-ink transition-colors group"
            >
              <span className="font-display italic font-bold text-marigold group-hover:text-ink text-3xl leading-none">公</span>
              <p className="mt-1.5 font-display font-semibold text-ink text-base">公車</p>
              <p className="text-[10px] font-mono uppercase tracking-widest text-ink-dim group-hover:text-ink/80">bus · live eta</p>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
