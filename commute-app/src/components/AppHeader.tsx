import { useRouteStore } from '../store/routeStore'

export function AppHeader() {
  const currentView = useRouteStore((s) => s.currentView)
  const setCurrentView = useRouteStore((s) => s.setCurrentView)
  const routes = useRouteStore((s) => s.routes)
  const editingRouteId = useRouteStore((s) => s.editingRouteId)

  const editingRoute = routes.find((r) => r.id === editingRouteId)

  return (
    <header className="flex items-center gap-3 bg-surface-800 border-b border-surface-600 px-4 py-3 shrink-0">
      {currentView === 'edit' && (
        <button
          onClick={() => setCurrentView('home')}
          className="text-gray-400 hover:text-accent-cyan text-lg leading-none transition-colors"
          aria-label="返回"
        >
          ←
        </button>
      )}

      <div className="flex-1 min-w-0">
        <h1 className="text-base font-bold text-gray-100 leading-tight truncate">
          {currentView === 'home' ? '通勤助手' : (editingRoute?.name ?? '編輯路線')}
        </h1>
        {currentView === 'home' && (
          <p className="text-xs text-gray-500">即時通勤資訊</p>
        )}
      </div>
    </header>
  )
}
