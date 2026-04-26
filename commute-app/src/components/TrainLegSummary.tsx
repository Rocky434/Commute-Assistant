import type { TrainLeg } from '../types/route'
import { useTrainServices } from '../hooks/useTrainServices'

interface Props {
  leg: TrainLeg
}

export function TrainLegSummary({ leg }: Props) {
  const { services, loading } = useTrainServices(leg.fromStationId, leg.toStationId)

  if (!leg.fromStationId || !leg.toStationId) {
    return (
      <div className="px-4 py-3 flex items-center gap-3">
        <span className="font-display italic text-cobalt text-lg leading-none">鐵</span>
        <span className="text-xs text-ink-dim font-mono uppercase tracking-widest">未設定站點</span>
      </div>
    )
  }

  const next = services.slice(0, 3)

  return (
    <div className="px-4 py-3">
      {/* Route label */}
      <div className="flex items-baseline gap-3 mb-2.5">
        <span className="font-display italic font-bold text-cobalt text-lg leading-none">鐵</span>
        <div className="flex-1 min-w-0 flex items-baseline gap-2">
          <span className="font-display font-semibold text-ink text-[15px] truncate"
                style={{ fontVariationSettings: "'opsz' 144" }}>
            {leg.fromStationName}
          </span>
          <span className="font-mono text-ink-ghost">→</span>
          <span className="font-display font-semibold text-ink text-[15px] truncate"
                style={{ fontVariationSettings: "'opsz' 144" }}>
            {leg.toStationName}
          </span>
        </div>
      </div>

      {/* Split-flap board */}
      <div className="bg-board text-paper shadow-board overflow-hidden">
        {/* Board header */}
        <div className="px-3 py-1 flex items-center justify-between border-b border-paper/10 text-[9px] font-mono uppercase tracking-widest text-paper/60">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-board-phosphor animate-pulse-dot" />
            Departure board
          </span>
          <span>NEXT 3</span>
        </div>

        {/* Rows */}
        <div className="divide-y divide-paper/5">
          {loading && next.length === 0 && (
            <div className="px-3 py-3 text-[11px] font-mono uppercase tracking-widest text-paper/50">
              loading…
            </div>
          )}

          {!loading && next.length === 0 && (
            <div className="px-3 py-3 text-[11px] font-mono uppercase tracking-widest text-paper/50">
              No services within 2h
            </div>
          )}

          {next.map((s) => (
            <div
              key={`${s.trainNo}-${s.departure}`}
              className="px-3 py-2 flex items-center gap-3 animate-flap"
            >
              {/* Train number — phosphor */}
              <span className="font-mono font-bold text-board-phosphor text-base tabular-nums w-14 shrink-0">
                {s.trainNo}
              </span>

              {/* Departure (large) */}
              <span className="font-mono font-bold text-paper text-lg tabular-nums tracking-tight">
                {s.departure}
              </span>

              <span className="text-paper/30 font-mono text-xs">→</span>

              <span className="font-mono text-paper/70 text-sm tabular-nums">
                {s.arrival}
              </span>

              {/* Delay badge */}
              <span className="ml-auto">
                {s.delayMin > 0 ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-vermillion/90 text-paper font-mono text-[10px] font-bold tracking-widest tabular-nums">
                    +{s.delayMin}′
                  </span>
                ) : (
                  <span className="font-mono text-[10px] uppercase tracking-widest text-pine">
                    on time
                  </span>
                )}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
