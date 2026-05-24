import { NavLink, Outlet } from 'react-router-dom'
import { Film, Users, CheckSquare, Settings, Archive, Search, Sparkles } from 'lucide-react'
import clsx from 'clsx'

const NAV = [
  { to: '/library', icon: Film, label: 'Library' },
  { to: '/highlights', icon: Sparkles, label: 'Highlights' },
  { to: '/search', icon: Search, label: 'Search' },
  { to: '/speakers', icon: Users, label: 'Speakers' },
  { to: '/tasks', icon: CheckSquare, label: 'Tasks' },
  { to: '/settings', icon: Settings, label: 'Settings' },
]

export function Layout() {
  return (
    <div className="flex h-screen bg-gray-50 text-gray-900">
      <aside className="flex w-56 flex-col border-r border-gray-200 bg-white">
        <div className="flex items-center gap-2 px-4 py-5 border-b border-gray-200">
          <Archive className="h-5 w-5 text-violet-600" />
          <span className="font-semibold text-sm tracking-tight">Stream Archive</span>
        </div>
        <nav className="flex-1 space-y-0.5 p-2 pt-3">
          {NAV.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-violet-50 text-violet-700'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900',
                )
              }
            >
              <Icon className="h-4 w-4 flex-shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}
