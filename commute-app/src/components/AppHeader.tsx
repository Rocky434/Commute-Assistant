import { useRouteStore } from '../store/routeStore'

const ISSUE_NUMBER = '№ 042'

function todayLabel() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const weekday = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()]
  return `${y} . ${m} . ${day} — 星期${weekday}`
}

export function AppHeader() {
  const currentView = useRouteStore((s) => s.currentView)
  const setCurrentView = useRouteStore((s) => s.setCurrentView)
  const routes = useRouteStore((s) => s.routes)
  const editingRouteId = useRouteStore((s) => s.editingRouteId)

  const editingRoute = routes.find((r) => r.id === editingRouteId)
  const isHome = currentView === 'home'

  return (
    <header className="shrink-0 bg-paper">
      {/* Top dateline strip */}
      <div className="px-5 pt-3 pb-1.5 flex items-center justify-between">
        <span className="eyebrow">{ISSUE_NUMBER}</span>
        <span className="eyebrow">{todayLabel()}</span>
      </div>

      <div className="rule-hard mx-5" />

      {/* Masthead */}
      <div className="px-5 py-3 flex items-end gap-3">
        {!isHome && (
          <button
            onClick={() => setCurrentView('home')}
            className="self-stretch flex items-center pr-3 -ml-1 text-ink hover:text-vermillion transition-colors group"
            aria-label="返回"
          >
            <span className="font-display text-3xl leading-none transition-transform group-hover:-translate-x-0.5">←</span>
          </button>
        )}

        <div className="flex-1 min-w-0">
          {isHome ? (
            <>
              <h1 className="font-display font-black text-ink leading-[0.92] tracking-[-0.02em]"
                  style={{ fontSize: 'clamp(28px, 7vw, 36px)', fontVariationSettings: "'opsz' 144, 'SOFT' 20" }}>
                通勤<span className="italic font-light text-vermillion">.</span>備忘錄
              </h1>
              <p className="mt-0.5 text-[11px] font-mono uppercase tracking-widest text-ink-dim">
                Commuter&apos;s Almanac &nbsp;·&nbsp; live transit edition
              </p>
            </>
          ) : (
            <>
              <p className="eyebrow mb-0.5">編輯路線 / Editing</p>
              <h1 className="font-display font-bold text-ink leading-tight tracking-tight truncate"
                  style={{ fontSize: 'clamp(20px, 5vw, 26px)' }}>
                {editingRoute?.name ?? '未命名路線'}
              </h1>
            </>
          )}
        </div>

        {isHome && (
          <div className="hidden xs:flex flex-col items-end shrink-0">
            <span className="stamp w-12 h-12 text-[9px] leading-none flex-col gap-0.5">
              <span>NT</span>
              <span className="text-[7px] tracking-widest">TPE</span>
            </span>
          </div>
        )}
      </div>

      <div className="rule-double mx-5" />
    </header>
  )
}
