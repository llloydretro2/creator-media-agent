import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { FolderOpen, Play, RefreshCw, Search, Download } from 'lucide-react'
import { mediaApi } from '../api/media'
import { projectsApi } from '../api/projects'
import { exportUrl } from '../api/search'
import { StatusBadge } from '../components/StatusBadge'
import type { MediaFile } from '../types'

function formatDuration(secs: number | null) {
  if (!secs) return '—'
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  const s = Math.floor(secs % 60)
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${m}:${String(s).padStart(2, '0')}`
}

function formatSize(bytes: number | null) {
  if (!bytes) return '—'
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(1)} GB`
  return `${(bytes / 1e6).toFixed(0)} MB`
}

export function LibraryPage() {
  const qc = useQueryClient()
  const [projectId, setProjectId] = useState<string>('')
  const [search, setSearch] = useState('')
  const [scanDir, setScanDir] = useState('')
  const [scanning, setScanning] = useState(false)
  const [scanMsg, setScanMsg] = useState('')

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: projectsApi.list,
  })

  const { data: media = [], isLoading } = useQuery({
    queryKey: ['media', projectId],
    queryFn: () => mediaApi.list(projectId || undefined),
    refetchInterval: 5000,
  })

  const processMut = useMutation({
    mutationFn: (ids: string[] | undefined) =>
      mediaApi.process(projectId, ids),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['media'] }),
  })

  const reprocessMut = useMutation({
    mutationFn: (id: string) => mediaApi.reprocess(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['media'] }),
  })

  const handleScan = async () => {
    if (!projectId || !scanDir) return
    setScanning(true)
    setScanMsg('')
    try {
      const res = await mediaApi.scan(projectId, scanDir)
      setScanMsg(`Scan complete: ${res.counts.new ?? 0} new, ${res.counts.moved ?? 0} moved, ${res.counts.skipped ?? 0} skipped`)
      qc.invalidateQueries({ queryKey: ['media'] })
    } catch (e: unknown) {
      setScanMsg((e as Error).message)
    } finally {
      setScanning(false)
    }
  }

  const filtered = media.filter(m =>
    m.file_name.toLowerCase().includes(search.toLowerCase()),
  )

  const scannedOrFailed = media.filter(m => m.status === 'scanned' || m.status === 'failed')

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Media Library</h1>
        <div className="flex items-center gap-2">
          {projectId && (
            <a
              href={exportUrl.projectZip(projectId)}
              download
              className="flex items-center gap-2 rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              <Download className="h-4 w-4" />
              Export ZIP
            </a>
          )}
          {scannedOrFailed.length > 0 && (
            <button
              onClick={() => processMut.mutate(undefined)}
              disabled={processMut.isPending || !projectId}
              className="flex items-center gap-2 rounded-md bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-50"
            >
              <Play className="h-4 w-4" />
              Process {scannedOrFailed.length} file{scannedOrFailed.length !== 1 ? 's' : ''}
            </button>
          )}
        </div>
      </div>

      {/* Scan bar */}
      <div className="rounded-lg border border-gray-200 bg-white p-4 space-y-3">
        <div className="flex gap-3">
          <select
            value={projectId}
            onChange={e => setProjectId(e.target.value)}
            className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
          >
            <option value="">All projects</option>
            {projects.map(p => (
              <option key={p.project_id} value={p.project_id}>{p.name}</option>
            ))}
          </select>
          <input
            value={scanDir}
            onChange={e => setScanDir(e.target.value)}
            placeholder="/path/to/media/folder"
            className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
          <button
            onClick={handleScan}
            disabled={scanning || !projectId || !scanDir}
            className="flex items-center gap-2 rounded-md border border-gray-300 px-4 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
          >
            <FolderOpen className="h-4 w-4" />
            {scanning ? 'Scanning…' : 'Scan'}
          </button>
        </div>
        {scanMsg && <p className="text-sm text-gray-600">{scanMsg}</p>}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Filter by filename…"
          className="w-full rounded-md border border-gray-300 pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
        />
      </div>

      {/* Table */}
      {isLoading ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 p-12 text-center">
          <FolderOpen className="mx-auto h-8 w-8 text-gray-400 mb-2" />
          <p className="text-sm text-gray-500">No media files yet. Scan a directory to get started.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr className="bg-gray-50">
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">File</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Duration</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Size</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filtered.map((m: MediaFile) => (
                <tr key={m.media_id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <Link to={`/media/${m.media_id}`} className="text-sm font-medium text-violet-700 hover:underline">
                      {m.file_name}
                    </Link>
                    {m.error_message && (
                      <p className="text-xs text-red-500 mt-0.5 truncate max-w-xs">{m.error_message}</p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={m.status} />
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">{formatDuration(m.duration_seconds)}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{formatSize(m.file_size)}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => reprocessMut.mutate(m.media_id)}
                      disabled={reprocessMut.isPending}
                      title="Reprocess"
                      className="text-gray-400 hover:text-gray-700"
                    >
                      <RefreshCw className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
