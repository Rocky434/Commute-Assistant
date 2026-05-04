import { useMemo } from 'react'
import type { BusLeg } from '../types/route'
import type { BusRouteBetween } from '../types/bus'
import { useBusRoutesEta } from '../hooks/useBusRoutesEta'
import { formatBusEta } from '../utils/busEta'

interface Props {
  leg: BusLeg
}

export function BusLegSummary({ leg }: Props) {
  // Defensive default — pre-migration persisted bus legs may lack `routes`.
  const savedRoutes = leg.routes ?? []

  const { routes, loading, lastUpdated } = useBusRoutesEta(
    leg.city, leg.fromStationId, leg.toStationId,
  )

  // Restrict the live list to the routes the user actually imported,
  // so newly-added routes that the city has since launched don't show up.
  const wantedKeys = useMemo(
    () => new Set(savedRoutes.map((r) => `${r.routeUid}|${r.direction}`)),
    [savedRoutes],
  )

  const liveRoutes = useMemo(() => {
    if (!routes) return null
    return routes
      .filter((r) => wantedKeys.has(`${r.routeUid}|${r.direction}`))
      .sort(byEta)
  }, [routes, wantedKeys])

  if (!leg.fromStationName || !leg.toStationName || savedRoutes.length === 0) {
    return (
      <div className="px-4 py-3 flex items-center gap-3">
        <span className="font-display italic text-marigold text-lg leading-none">公</span>
        <span className="text-xs text-ink-dim font-mono uppercase tracking-widest">未設定路線</span>
      </div>
    )
  }

  const updated = lastUpdated
    ? `${pad2(lastUpdated.getHours())}:${pad2(lastUpdated.getMinutes())}:${pad2(lastUpdated.getSeconds())}`
    : '—'

  // Use saved imported routes as the row template so the list is stable
  // even before the first poll resolves.
  const rows = savedRoutes.map((saved) => {
    const live = liveRoutes?.find(
      (r) => r.routeUid === saved.routeUid && r.direction === saved.direction,
    )
    return { saved, live }
  }).sort((a, b) => byEta(
    a.live ?? toFakeRoute(a.saved),
    b.live ?? toFakeRoute(b.saved),
  ))

  return (
    <div className="px-4 py-3">
      {/* From → To header */}
      <div className="flex items-baseline gap-3 mb-2.5">
        <span className="font-display italic font-bold text-marigold text-lg leading-none">公</span>
        <div className="flex-1 min-w-0 flex items-baseline gap-2">
          <span className="font-display font-semibold text-ink text-[13px] truncate"
                style={{ fontVariationSettings: "'opsz' 144" }}>
            {leg.fromStationName}
          </span>
          <span className="font-mono text-ink-ghost text-xs">→</span>
          <span className="font-display font-semibold text-ink text-[13px] truncate"
                style={{ fontVariationSettings: "'opsz' 144" }}>
            {leg.toStationName}
          </span>
        </div>
      </div>

      {/* Live board */}
      <div className="bg-board text-paper shadow-board overflow-hidden">
        <div className="px-3 py-1 flex items-center justify-between border-b border-paper/10 text-[9px] font-mono uppercase tracking-widest text-paper/60">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-marigold animate-pulse-dot" />
            到站時間 · {savedRoutes.length} routes · 30s refresh
          </span>
          <span>UPD {updated}</span>
        </div>

        <ul className="divide-y divide-paper/10">
          {rows.map(({ saved, live }) => {
            const display = live
              ? formatBusEta(live.estimateSec, live.stopStatus)
              : { label: loading ? '…' : '—', tone: 'text-ink-dim', minutes: null }
            // Wall-clock arrival at the boarding stop = poll timestamp + remaining seconds.
            // Anchored to lastUpdated so the displayed time doesn't drift between polls.
            const arrivalAt = live && live.estimateSec !== null && lastUpdated
              ? new Date(lastUpdated.getTime() + live.estimateSec * 1000)
              : null
            const clock = arrivalAt
              ? `${pad2(arrivalAt.getHours())}:${pad2(arrivalAt.getMinutes())}`
              : '—:—'
            const clockTone = arrivalAt ? 'text-marigold' : 'text-paper/30'
            return (
              <li
                key={`${saved.routeUid}-${saved.direction}`}
                className="px-3 py-3 flex items-center gap-3 animate-flap"
              >
                <div className="shrink-0 min-w-[3.25rem]">
                  <p className="font-display font-bold text-marigold text-lg leading-none"
                     style={{ fontVariationSettings: "'opsz' 144" }}>
                    {saved.routeName}
                  </p>
                  <p className="font-mono text-[9px] uppercase tracking-widest text-paper/55 mt-1 truncate max-w-[8rem]">
                    往 {saved.destination}
                  </p>
                </div>
                <div className="ml-auto text-right shrink-0">
                  <p className="eyebrow text-paper/60 mb-0.5">到站 · arrives</p>
                  <p className={`font-display font-black tabular-nums leading-none ${clockTone}`}
                     style={{ fontSize: '28px', fontVariationSettings: "'opsz' 144, 'SOFT' 50" }}>
                    {clock}
                  </p>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-paper/60 mt-1">
                    {display.label}
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

// Sort key: actively-arriving (status 0 with ETA) first by smallest ETA,
// then status-blocked rows after, with anything missing data last.
function sortRank(r: BusRouteBetween): number {
  if (r.stopStatus !== 0) return 9_999_999
  if (r.estimateSec === null) return 9_000_000
  return r.estimateSec
}

function byEta(a: BusRouteBetween, b: BusRouteBetween): number {
  return sortRank(a) - sortRank(b)
}

function toFakeRoute(saved: { routeUid: string; direction: number }): BusRouteBetween {
  return {
    routeUid: saved.routeUid,
    routeName: '',
    direction: saved.direction,
    destination: '',
    boardSeq: 0,
    alightSeq: 0,
    stopCount: 0,
    estimateSec: null,
    stopStatus: 0,
  }
}
