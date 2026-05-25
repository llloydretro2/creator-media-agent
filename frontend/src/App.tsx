import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { Layout } from './components/Layout'
import { LibraryPage } from './pages/LibraryPage'
import { MediaDetailPage } from './pages/MediaDetailPage'
import { SpeakersPage } from './pages/SpeakersPage'
import { SpeakerDetailPage } from './pages/SpeakerDetailPage'
import { TasksPage } from './pages/TasksPage'
import { SettingsPage } from './pages/SettingsPage'
import { SearchPage } from './pages/SearchPage'
import { SetupPage } from './pages/SetupPage'
import { HighlightsPage } from './pages/HighlightsPage'
import { projectsApi } from './api/projects'
import { LangProvider } from './i18n'

const qc = new QueryClient({
  defaultOptions: { queries: { staleTime: 10_000, retry: 1 } },
})

function SetupGuard({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { data: projects } = useQuery({
    queryKey: ['projects'],
    queryFn: projectsApi.list,
  })

  useEffect(() => {
    if (projects && projects.length === 0 && !pathname.startsWith('/setup')) {
      navigate('/setup', { replace: true })
    }
  }, [projects, pathname, navigate])

  return <>{children}</>
}

export default function App() {
  return (
    <QueryClientProvider client={qc}>
      <LangProvider>
      <BrowserRouter>
        <SetupGuard>
          <Routes>
            <Route path="/setup" element={<SetupPage />} />
            <Route element={<Layout />}>
              <Route index element={<Navigate to="/library" replace />} />
              <Route path="library" element={<LibraryPage />} />
              <Route path="highlights" element={<HighlightsPage />} />
              <Route path="search" element={<SearchPage />} />
              <Route path="media/:mediaId" element={<MediaDetailPage />} />
              <Route path="speakers" element={<SpeakersPage />} />
              <Route path="speakers/:speakerId" element={<SpeakerDetailPage />} />
              <Route path="tasks" element={<TasksPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
          </Routes>
        </SetupGuard>
      </BrowserRouter>
      </LangProvider>
    </QueryClientProvider>
  )
}
