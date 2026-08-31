import { AppHeader } from './components/AppHeader'
import { HomePage } from './components/HomePage'
import { RouteEditPage } from './components/RouteEditPage'
import { useRouteStore } from './store/routeStore'

export default function App() {
  const currentView = useRouteStore((s) => s.currentView)

  return (
    <div className="flex flex-col h-full bg-paper">
      <AppHeader />
      {currentView === 'home' ? <HomePage /> : <RouteEditPage />}
    </div>
  )
}
