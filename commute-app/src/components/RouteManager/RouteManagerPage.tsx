import { useState } from 'react'
import { useRouteStore } from '../../store/routeStore'
import { RouteCard } from './RouteCard'

export function RouteManagerPage() {
  const routes = useRouteStore((s) => s.routes)
  const addRoute = useRouteStore((s) => s.addRoute)
  const [newName, setNewName] = useState('')

  function handleAdd() {
    const name = newName.trim() || `路線 ${routes.length + 1}`
    addRoute(name)
    setNewName('')
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 max-w-2xl mx-auto w-full">
      <h2 className="text-lg font-bold text-gray-800 mb-4">我的通勤路線</h2>

      {routes.length === 0 && (
        <div className="text-center py-12 text-gray-400">
          <p className="text-4xl mb-3">🗺️</p>
          <p className="text-sm">尚未設定任何路線</p>
          <p className="text-xs mt-1">點擊下方新增你的第一條通勤路線</p>
        </div>
      )}

      <div className="flex flex-col gap-4">
        {routes.map((r) => (
          <RouteCard key={r.id} route={r} />
        ))}
      </div>

      {/* Add route */}
      <div className="mt-6 flex gap-2">
        <input
          type="text"
          placeholder="路線名稱（例如：上班路線）"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
          className="flex-1 border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-blue-400"
        />
        <button
          onClick={handleAdd}
          className="bg-blue-500 text-white rounded-lg px-4 py-2 text-sm hover:bg-blue-600"
        >
          新增路線
        </button>
      </div>
    </div>
  )
}
