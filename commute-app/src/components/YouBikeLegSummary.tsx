import type { YouBikeLeg } from '../types/route'
import { useYoubikeStations } from '../hooks/useYoubikeStations'

interface Props {
  leg: YouBikeLeg
}

export function YouBikeLegSummary({ leg }: Props) {
  const { stations } = useYoubikeStations({
    lat: leg.stationLat ?? undefined,
    lng: leg.stationLng ?? undefined,
    enabled: leg.stationLat !== null,
  })

  const station = stations.find((s) => s.id === leg.stationId) ?? stations[0]

  if (!leg.stationName) {
    return (
      <div className="px-4 py-3 flex items-center gap-3">
        <span className="font-display italic text-pine text-lg leading-none">{leg.legMode === 'rent' ? '借' : '還'}</span>
        <span className="text-xs text-ink-dim font-mono uppercase tracking-widest">未設定站點</span>
      </div>
    )
  }

  const isRent = leg.legMode === 'rent'
  // The "primary" count for this leg's mode
  const primaryCount = station ? (isRent ? station.bikes : station.slots) : null
  const secondaryCount = station ? (isRent ? station.slots : station.bikes) : null

  // Status color
  const statusTone = primaryCount === null
    ? 'pending'
    : primaryCount === 0
      ? 'critical'
      : primaryCount <= 5
        ? 'warning'
        : 'good'

  const statusColor =
    statusTone === 'good' ? 'text-pine'
    : statusTone === 'warning' ? 'text-marigold'
    : statusTone === 'critical' ? 'text-vermillion'
    : 'text-ink-dim'

  return (
    <div className="px-4 py-3">
      <div className="flex items-stretch gap-3">
        {/* Mode chip */}
        <div className="flex flex-col items-center justify-center shrink-0 w-12 bg-paper-deep border border-rule-soft py-2">
          <span className="font-display italic font-bold text-pine text-2xl leading-none">
            {isRent ? '借' : '還'}
          </span>
          <span className="font-mono text-[8px] uppercase tracking-widest text-ink-dim mt-1">
            {isRent ? 'rent' : 'return'}
          </span>
        </div>

        {/* Station name + counts */}
        <div className="flex-1 min-w-0 flex flex-col">
          <p className="font-display font-semibold text-ink text-[15px] leading-tight truncate"
             style={{ fontVariationSettings: "'opsz' 144" }}>
            {leg.stationName}
          </p>

          <div className="flex items-baseline gap-4 mt-1">
            {primaryCount !== null ? (
              <>
                <div className="flex items-baseline gap-1.5">
                  <span className={`font-display font-black tabular-nums leading-none ${statusColor}`}
                        style={{ fontSize: '36px', fontVariationSettings: "'opsz' 144, 'SOFT' 50" }}>
                    {primaryCount}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-widest text-ink-dim">
                    {isRent ? 'bikes' : 'slots'}
                  </span>
                </div>

                <div className="flex items-baseline gap-1.5 self-end pb-0.5">
                  <span className="text-ink-dim font-mono">/</span>
                  <span className="font-mono text-ink-soft tabular-nums text-base font-semibold">
                    {secondaryCount}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-widest text-ink-dim">
                    {isRent ? 'slots' : 'bikes'}
                  </span>
                </div>
              </>
            ) : (
              <span className="font-mono text-[11px] uppercase tracking-widest text-ink-dim">
                載入中…
              </span>
            )}
          </div>
        </div>

        {/* Status pip */}
        <div className="self-start">
          {statusTone === 'critical' && (
            <span className="stamp w-12 h-12 text-vermillion text-[9px]">售罄</span>
          )}
          {statusTone === 'warning' && (
            <span className="stamp w-12 h-12 text-marigold text-[9px]">少量</span>
          )}
          {statusTone === 'good' && (
            <span className="font-mono text-[10px] uppercase tracking-widest text-pine flex items-center gap-1 mt-1">
              <span className="w-1.5 h-1.5 rounded-full bg-pine animate-pulse-dot" />
              ok
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
