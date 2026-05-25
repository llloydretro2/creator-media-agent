import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { FolderOpen, Play, RefreshCw, Search, Download, Trash2, Heart } from 'lucide-react'
import { mediaApi, type MediaSort } from '../api/media'
import { projectsApi } from '../api/projects'
import { exportUrl } from '../api/search'
import { StatusBadge } from '../components/StatusBadge'
import { useLang } from '../i18n'
import type { MediaFile, MediaStatus } from '../types'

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

const PROCESSING_STATUSES: MediaStatus[] = [
  'scanned', 'audio_extracted', 'transcribed', 'diarized',
  'speaker_matched', 'summarized', 'interactions_extracted',
]

type StatusFilter = 'all' | 'processing' | 'completed' | 'failed' | 'favorites'

function statusFilterMatch(m: MediaFile, filter: StatusFilter): boolean {
  if (filter === 'all') return true
  if (filter === 'favorites') return m.is_favorite === 1
  if (filter === 'completed') return m.status === 'completed'
  if (filter === 'failed') return m.status === 'failed'
  if (filter === 'processing') return PROCESSING_STATUSES.includes(m.status)
  return true
}

function DeleteConfirm({ name, onConfirm, onCancel }: { name: string; onConfirm: () => void; onCancel: () => void }) {
  const { t } = useLang()
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div className="bg-white rounded-lg shadow-lg p-6 w-96 space-y-4">
        <h3 className="font-semibold text-gray-900">{t('library.deleteTitle')}</h3>
        <p className="text-sm text-gray-600">
          <strong className="font-medium">{name}</strong> {t('library.deleteBody')}
        </p>
        <div className="flex justify-end gap-2">
          <button onClick={onCancel} className="px-4 py-2 text-sm rounded-md border border-gray-300 hover:bg-gray-50">
            {t('common.cancel')}
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 text-sm rounded-md bg-red-600 text-white hover:bg-red-700"
          >
            {t('common.delete')}
          </button>
        </div>
      </div>
    </div>
  )
}

export function LibraryPage() {
  const { t, lang } = useLang()
  const qc = useQueryClient()
  const [projectId, setProjectId] = useState<string>('')
  const [search, setSearch] = useState('')
  const [scanDir, setScanDir] = useState('')
  const [scanning, setScanning] = useState(false)
  const [scanMsg, setScanMsg] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [sort, setSort] = useState<MediaSort>('created_at_desc')
  const [confirmDelete, setConfirmDelete] = useState<MediaFile | null>(null)

  const SORT_OPTIONS: { value: MediaSort; label: string }[] = [
    { value: 'created_at_desc', label: t('library.sortNewest') },
    { value: 'created_at_asc',  label: t('library.sortOldest') },
    { value: 'duration_desc',   label: t('library.sortDuration') },
    { value: 'clip_score_desc', label: t('library.sortClipScore') },
  ]

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: projectsApi.list,
  })

  const { data: media = [], isLoading } = useQuery({
    queryKey: ['media', projectId, sort],
    queryFn: () => mediaApi.list(projectId || undefined, sort),
    refetchInterval: 5000,
  })

  const processMut = useMutation({
    mutationFn: (ids: string[] | undefined) => mediaApi.process(projectId, ids),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['media'] }),
  })

  const reprocessMut = useMutation({
    mutationFn: (id: string) => mediaApi.reprocess(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['media'] }),
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => mediaApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['media'] })
      setConfirmDelete(null)
    },
  })

  const favoriteMut = useMutation({
    mutationFn: ({ id, value }: { id: string; value: boolean }) => mediaApi.toggleFavorite(id, value),
    onMutate: async ({ id, value }) => {
      await qc.cancelQueries({ queryKey: ['media'] })
      const prev = qc.getQueryData<MediaFile[]>(['media', projectId, sort])
      qc.setQueryData<MediaFile[]>(['media', projectId, sort], old =>
        old?.map(m => m.media_id === id ? { ...m, is_favorite: value ? 1 : 0 } : m)
      )
      return { prev }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(['media', projectId, sort], ctx.prev)
    },
  })

  const handleScan = async () => {
    if (!projectId || !scanDir) return
    setScanning(true)
    setScanMsg('')
    try {
      const res = await mediaApi.scan(projectId, scanDir)
      const n = res.counts.new ?? 0
      const mv = res.counts.moved ?? 0
      const sk = res.counts.skipped ?? 0
      if (lang === 'zh') {
        setScanMsg(`${t('library.scanDone')}：${n} ${t('library.scanNew')}，${mv} ${t('library.scanMoved')}，${sk} ${t('library.scanSkipped')}`)
      } else {
        setScanMsg(`${t('library.scanDone')}: ${n} ${t('library.scanNew')}, ${mv} ${t('library.scanMoved')}, ${sk} ${t('library.scanSkipped')}`)
      }
      qc.invalidateQueries({ queryKey: ['media'] })
    } catch (e: unknown) {
      setScanMsg((e as Error).message)
    } finally {
      setScanning(false)
    }
  }

  const counts = useMemo(() => ({
    all:        media.length,
    processing: media.filter(m => PROCESSING_STATUSES.includes(m.status)).length,
    completed:  media.filter(m => m.status === 'completed').length,
    failed:     media.filter(m => m.status === 'failed').length,
    favorites:  media.filter(m => m.is_favorite === 1).length,
  }), [media])

  const filtered = useMemo(() =>
    media.filter(m =>
      statusFilterMatch(m, statusFilter) &&
      m.file_name.toLowerCase().includes(search.toLowerCase()),
    ), [media, statusFilter, search])

  const scannedOrFailed = media.filter(m => m.status === 'scanned' || m.status === 'failed')

  const chipCls = (active: boolean) =>
    `px-3 py-1 rounded-full text-xs font-medium cursor-pointer transition-colors ${
      active ? 'bg-violet-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
    }`

  const chips: { key: StatusFilter; label: string }[] = [
    { key: 'all',        label: t('library.filterAll') },
    { key: 'favorites',  label: t('library.filterFav') },
    { key: 'processing', label: t('library.filterProc') },
    { key: 'completed',  label: t('library.filterDone') },
    { key: 'failed',     label: t('library.filterFailed') },
  ]

  return (
    <div className="p-6 space-y-6">
      {confirmDelete && (
        <DeleteConfirm
          name={confirmDelete.file_name}
          onConfirm={() => deleteMut.mutate(confirmDelete.media_id)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}

      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">{t('library.title')}</h1>
        <div className="flex items-center gap-2">
          {projectId && (
            <a
              href={exportUrl.projectZip(projectId)}
              download
              className="flex items-center gap-2 rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              <Download className="h-4 w-4" />
              {t('library.exportZip')}
            </a>
          )}
          {scannedOrFailed.length > 0 && (
            <button
              onClick={() => processMut.mutate(undefined)}
              disabled={processMut.isPending || !projectId}
              className="flex items-center gap-2 rounded-md bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-50"
            >
              <Play className="h-4 w-4" />
              {lang === 'zh'
                ? `${t('library.processBtn')} ${scannedOrFailed.length} ${t('library.files')}`
                : `${t('library.processBtn')} ${scannedOrFailed.length} ${t('library.files')}${scannedOrFailed.length !== 1 ? 's' : ''}`
              }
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
            <option value="">{t('common.allProjects')}</option>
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
            {scanning ? t('library.scanning') : t('library.scan')}
          </button>
        </div>
        {scanMsg && <p className="text-sm text-gray-600">{scanMsg}</p>}
      </div>

      {/* Filters row */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={t('library.filterByName')}
              className="rounded-md border border-gray-300 pl-9 pr-4 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 w-64"
            />
          </div>
          <div className="flex items-center gap-1.5">
            {chips.map(c => (
              <button key={c.key} onClick={() => setStatusFilter(c.key)} className={chipCls(statusFilter === c.key)}>
                {c.label}
                {counts[c.key] > 0 && (
                  <span className={`ml-1.5 ${statusFilter === c.key ? 'text-violet-200' : 'text-gray-400'}`}>
                    {counts[c.key]}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
        <select
          value={sort}
          onChange={e => setSort(e.target.value as MediaSort)}
          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
        >
          {SORT_OPTIONS.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      {isLoading ? (
        <p className="text-sm text-gray-500">{t('common.loading')}</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 p-12 text-center">
          <FolderOpen className="mx-auto h-8 w-8 text-gray-400 mb-2" />
          <p className="text-sm text-gray-500">
            {media.length === 0 ? t('library.empty') : t('library.noMatch')}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr className="bg-gray-50">
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('library.colFile')}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('library.colStatus')}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('library.colDuration')}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('library.colSize')}</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filtered.map((m: MediaFile) => (
                <tr key={m.media_id} className="hover:bg-gray-50 group">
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
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => favoriteMut.mutate({ id: m.media_id, value: m.is_favorite !== 1 })}
                        title={m.is_favorite === 1 ? t('library.removeFav') : t('library.addFav')}
                        className={m.is_favorite === 1 ? 'text-red-500' : 'text-gray-300 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity'}
                      >
                        <Heart className="h-4 w-4" fill={m.is_favorite === 1 ? 'currentColor' : 'none'} />
                      </button>
                      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => reprocessMut.mutate(m.media_id)}
                          disabled={reprocessMut.isPending}
                          title={t('common.reprocess')}
                          className="text-gray-400 hover:text-gray-700"
                        >
                          <RefreshCw className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setConfirmDelete(m)}
                          title={t('library.deleteTitle')}
                          className="text-gray-400 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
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
