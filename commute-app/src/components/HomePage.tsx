import { useState } from 'react'
import { useRouteStore } from '../store/routeStore'
import { useGeolocation } from '../hooks/useGeolocation'
import { useWeather } from '../hooks/useWeather'
import { WeatherPanel } from './Dashboard/WeatherPanel'
import { RouteSummaryCard } from './RouteSummaryCard'

export function HomePage() {
  const routes = useRouteStore((s) => s.routes)
  const addRoute = useRouteStore((s) => s.addRoute)
  const setEditingRoute = useRouteStore((s) => s.setEditingRoute)
  const setCurrentView = useRouteStore((s) => s.setCurrentView)
  const [newName, setNewName] = useState('')

  const { location } = useGeolocation()
  const firstRouteWithCoords = routes.find((r) => r.weatherLat !== null)
  const weatherLat = firstRouteWithCoords?.weatherLat ?? location?.lat ?? null
  const weatherLng = firstRouteWithCoords?.weatherLng ?? location?.lng ?? null
  const { weather } = useWeather(weatherLat, weatherLng)

  function handleAdd() {
    const name = newName.trim() || `路線 ${routes.length + 1}`
    addRoute(name)
    setNewName('')
    setTimeout(() => {
      const store = useRouteStore.getState()
      const added = store.routes[store.routes.length - 1]
      if (added) {
        setEditingRoute(added.id)
        setCurrentView('edit')
      }
    }, 0)
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-2xl mx-auto w-full px-5 py-6">
        {/* SECTION I — Forecast */}
        <SectionHead numeral="I" eyebrow="Section · 01" title="Forecast" subtitle="今日天氣" />
        {weather ? (
          <WeatherPanel weather={weather} />
        ) : (
          <ForecastPlaceholder hasLocation={Boolean(weatherLat && weatherLng)} />
        )}

        {/* SECTION II — Routes */}
        <div className="mt-10">
          <SectionHead
            numeral="II"
            eyebrow="Section · 02"
            title="Routes"
            subtitle={`${routes.length} 條路線備忘錄`}
            extra={
              <span className="font-mono text-[11px] text-ink-dim tabular-nums">
                {String(routes.length).padStart(2, '0')} / 99
              </span>
            }
          />

          {routes.length === 0 ? (
            <EmptyRoutes />
          ) : (
            <ul className="flex flex-col gap-3">
              {routes.map((r, i) => (
                <li key={r.id} className="animate-slide-in" style={{ animationDelay: `${i * 60}ms` }}>
                  <RouteSummaryCard route={r} index={i} />
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Add route — composer */}
        <div className="mt-8">
          <SectionHead numeral="✦" eyebrow="Append" title="New entry" subtitle="新增一條路線" />
          <div className="bg-paper-deep border border-rule-soft shadow-card overflow-hidden">
            <div className="flex items-stretch">
              <div className="flex items-center justify-center w-12 bg-ink text-paper font-display italic text-xl">
                +
              </div>
              <input
                type="text"
                placeholder="路線名稱（如：早班通勤、週末出遊）"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                className="flex-1 bg-transparent px-4 py-3 text-[15px] font-display text-ink placeholder-ink-ghost outline-none"
              />
              <button
                onClick={handleAdd}
                className="px-5 bg-vermillion text-paper font-mono uppercase tracking-widest text-[11px] hover:bg-vermillion-deep transition-colors"
              >
                Submit ›
              </button>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-ink-dim font-mono">
            按 Enter 即可建立並開始編輯路段。
          </p>
        </div>

        {/* Colophon */}
        <footer className="mt-12 mb-4">
          <div className="rule-soft mb-3" />
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-ink-dim">
            <span>Printed in Taipei</span>
            <span>本期 · live edition</span>
          </div>
        </footer>
      </div>
    </div>
  )
}

interface SectionHeadProps {
  numeral: string
  eyebrow: string
  title: string
  subtitle: string
  extra?: React.ReactNode
}

function SectionHead({ numeral, eyebrow, title, subtitle, extra }: SectionHeadProps) {
  return (
    <div className="mb-3">
      <div className="flex items-baseline gap-3 mb-1">
        <span className="font-display italic text-vermillion text-2xl leading-none tracking-tight">
          {numeral}
        </span>
        <span className="eyebrow">{eyebrow}</span>
        {extra && <span className="ml-auto">{extra}</span>}
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display font-bold text-ink text-[28px] leading-none tracking-tight"
            style={{ fontVariationSettings: "'opsz' 144, 'SOFT' 30" }}>
          {title}
          <span className="text-ink-dim font-light italic ml-2 text-[20px]">— {subtitle}</span>
        </h2>
      </div>
      <div className="rule-hard mt-2" />
    </div>
  )
}

function EmptyRoutes() {
  return (
    <div className="bg-paper-deep border border-dashed border-rule-soft px-6 py-10 text-center">
      <p className="font-display italic text-ink text-3xl leading-tight mb-2">
        備忘錄空白如紙。
      </p>
      <p className="text-sm text-ink-soft max-w-xs mx-auto leading-relaxed">
        尚未紀錄任何路線。從 YouBike 站到台鐵車次，組合你的每日行旅。
      </p>
      <div className="mt-5 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-vermillion">
        <span className="w-6 h-px bg-vermillion" />
        Begin below
        <span className="w-6 h-px bg-vermillion" />
      </div>
    </div>
  )
}

function ForecastPlaceholder({ hasLocation }: { hasLocation: boolean }) {
  return (
    <div className="bg-paper-deep border border-rule-soft px-5 py-6 text-center">
      <p className="eyebrow mb-2">Awaiting reading</p>
      <p className="font-display text-xl text-ink-soft italic">
        {hasLocation ? '正在取得氣象觀測…' : '請允許定位以取得天氣'}
      </p>
    </div>
  )
}
