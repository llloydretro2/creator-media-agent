import { NavLink, Outlet } from 'react-router-dom'
import { Film, Users, CheckSquare, Settings, Archive, Search, Sparkles } from 'lucide-react'
import clsx from 'clsx'
import { useLang } from '../i18n'

export function Layout() {
  const { t, lang, toggle } = useLang()

  const NAV = [
    { to: '/library',    icon: Film,        label: t('nav.library') },
    { to: '/highlights', icon: Sparkles,    label: t('nav.highlights') },
    { to: '/search',     icon: Search,      label: t('nav.search') },
    { to: '/speakers',   icon: Users,       label: t('nav.speakers') },
    { to: '/tasks',      icon: CheckSquare, label: t('nav.tasks') },
    { to: '/settings',   icon: Settings,    label: t('nav.settings') },
  ]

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
        <div className="p-3 border-t border-gray-100">
          <button
            onClick={toggle}
            className="w-full flex items-center justify-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium text-gray-500 hover:bg-gray-100 transition-colors"
            title={lang === 'zh' ? 'Switch to English' : '切换为中文'}
          >
            <span className="text-base leading-none">{lang === 'zh' ? '🌐' : '🌐'}</span>
            {lang === 'zh' ? 'English' : '中文'}
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}
