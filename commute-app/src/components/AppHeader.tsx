import { useRouteStore } from '../store/routeStore'

export function AppHeader() {
  const currentView = useRouteStore((s) => s.currentView)
  const setCurrentView = useRouteStore((s) => s.setCurrentView)
  const routes = useRouteStore((s) => s.routes)
  const activeRouteId = useRouteStore((s) => s.activeRouteId)

  const activeRoute = routes.find((r) => r.id === activeRouteId)

  return (
    <header className="flex items-center gap-3 bg-white border-b px-4 py-3 shadow-sm shrink-0">
      {currentView === 'dashboard' && (
        <button
          onClick={() => setCurrentView('manager')}
          className="text-gray-500 hover:text-gray-800 text-lg leading-none"
          aria-label="返回"
        >
          ←
        </button>
      )}

      <div className="flex-1 min-w-0">
        <h1 className="text-base font-bold text-gray-800 leading-tight truncate">
          {currentView === 'manager'
            ? '通勤助手'
            : (activeRoute?.name ?? '路線資訊')}
        </h1>
        {currentView === 'manager' && (
          <p className="text-xs text-gray-400">管理你的通勤路線</p>
        )}
      </div>

      {currentView === 'manager' && (
        <div className="flex gap-1">
          <button
            onClick={() => setCurrentView('manager')}
            className={`px-3 py-1 text-xs rounded-full ${currentView === 'manager' ? 'bg-blue-500 text-white' : 'text-gray-500'}`}
          >
            路線
          </button>
        </div>
      )}
    </header>
  )
}
