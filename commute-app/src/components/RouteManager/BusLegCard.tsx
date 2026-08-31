import { useState } from 'react'
import type { BusLeg } from '../../types/route'
import { BusMapPickerModal, type BusMapPickResult } from './BusMapPickerModal'

interface Props {
  leg: BusLeg
  userLocation?: { lat: number; lng: number } | null
  onUpdate: (leg: BusLeg) => void
  onDelete: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  isFirst: boolean
  isLast: boolean
}

export function BusLegCard({
  leg, userLocation, onUpdate, onDelete, onMoveUp, onMoveDown, isFirst, isLast,
}: Props) {
  const [picking, setPicking] = useState(false)

  function handlePick(result: BusMapPickResult) {
    onUpdate({
      ...leg,
      city: result.city,
      cityName: result.cityName,
      fromStationId: result.from.stationId,
      fromStationName: result.from.name,
      fromLat: result.from.lat,
      fromLng: result.from.lng,
      toStationId: result.to.stationId,
      toStationName: result.to.name,
      toLat: result.to.lat,
      toLng: result.to.lng,
      routes: result.routes.map((r) => ({
        routeUid: r.routeUid,
        routeName: r.routeName,
        direction: r.direction,
        destination: r.destination,
      })),
    })
  }

  const hasSelection = !!(leg.fromStationName && leg.toStationName)
  const savedRoutes = leg.routes ?? []
  const routeCount = savedRoutes.length

  return (
    <>
      <div className="bg-paper-deep border border-rule shadow-card overflow-hidden">
        {/* Header strip */}
        <div className="flex items-center gap-2 bg-marigold text-paper px-3 py-1.5">
          <span className="font-display italic font-bold text-lg leading-none">公</span>
          <span className="font-mono text-[10px] uppercase tracking-widest flex-1">BUS · 公車</span>

          <div className="flex items-center gap-0.5">
            {!isFirst && (
              <button onClick={onMoveUp} className="px-1.5 py-0.5 text-paper/70 hover:text-paper transition-colors" title="上移">↑</button>
            )}
            {!isLast && (
              <button onClick={onMoveDown} className="px-1.5 py-0.5 text-paper/70 hover:text-paper transition-colors" title="下移">↓</button>
            )}
            <button onClick={onDelete} className="px-1.5 py-0.5 text-paper/70 hover:text-paper hover:bg-vermillion-deep transition-colors" title="刪除">✕</button>
          </div>
        </div>

        {/* Body */}
        <button
          onClick={() => setPicking(true)}
          className="w-full text-left px-4 py-3 hover:bg-paper transition-colors group"
        >
          {hasSelection ? (
            <div className="space-y-2">
              {/* From → To */}
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <div className="min-w-0">
                  <p className="eyebrow text-pine mb-0.5">上 · From</p>
                  <p className="font-display font-semibold text-ink truncate text-[15px] leading-tight"
                     style={{ fontVariationSettings: "'opsz' 144" }}>
                    {leg.fromStationName}
                  </p>
                </div>
                <span className="font-display italic text-marigold text-2xl leading-none">→</span>
                <div className="min-w-0">
                  <p className="eyebrow text-vermillion mb-0.5">下 · To</p>
                  <p className="font-display font-semibold text-ink truncate text-[15px] leading-tight"
                     style={{ fontVariationSettings: "'opsz' 144" }}>
                    {leg.toStationName}
                  </p>
                </div>
              </div>

              {/* Route count + change link */}
              <div className="flex items-baseline justify-between gap-2 pt-1 border-t border-rule-soft">
                <span className="font-mono text-[10px] uppercase tracking-widest text-ink-dim">
                  {leg.cityName} · {routeCount} 條路線可搭
                </span>
                <span className="font-mono text-[10px] uppercase tracking-widest text-marigold group-hover:text-vermillion shrink-0">
                  ✎ change
                </span>
              </div>

              {/* Route badges */}
              {routeCount > 0 && (
                <div className="flex flex-wrap gap-1">
                  {savedRoutes.map((r) => (
                    <span
                      key={`${r.routeUid}-${r.direction}`}
                      className="inline-flex items-baseline gap-1 px-1.5 py-0.5 bg-paper border border-rule-soft"
                    >
                      <span className="font-display font-bold text-marigold-deep text-[13px] leading-none"
                            style={{ fontVariationSettings: "'opsz' 144" }}>
                        {r.routeName}
                      </span>
                      <span className="font-mono text-[9px] uppercase tracking-widest text-ink-dim truncate max-w-[8rem]">
                        往 {r.destination}
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div>
              <p className="eyebrow mb-1">Pick on map · 地圖選兩站</p>
              <p className="font-display italic text-ink-dim text-lg group-hover:text-vermillion">
                點擊開啟地圖 →
              </p>
              <p className="text-[11px] font-mono text-ink-dim mt-1">
                先選縣市，地圖上點擊兩個站牌（上車、下車），系統自動匯入所有可搭路線
              </p>
            </div>
          )}
        </button>
      </div>

      {picking && (
        <BusMapPickerModal
          initialCity={leg.city}
          userLocation={userLocation ?? null}
          onSelect={handlePick}
          onClose={() => setPicking(false)}
        />
      )}
    </>
  )
}
