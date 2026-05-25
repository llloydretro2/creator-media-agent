import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Pencil, Star, Users, GitMerge, ChevronDown, ChevronUp, Zap, Check, X } from 'lucide-react'
import { speakersApi } from '../api/speakers'
import { projectsApi } from '../api/projects'
import { suggestionsApi } from '../api/speakerSuggestions'
import { useLang } from '../i18n'
import type { Speaker, SpeakerRole, SpeakerMatchSuggestion } from '../types'

function formatDuration(secs: number) {
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

function ConfidenceBadge({ value }: { value: number }) {
  const { t } = useLang()
  const pct = Math.round(value * 100)
  const cls =
    value >= 0.8 ? 'bg-green-50 text-green-700' :
    value >= 0.65 ? 'bg-amber-50 text-amber-700' :
    'bg-gray-100 text-gray-500'
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}>
      {pct}{t('speakers.match')}
    </span>
  )
}

function SuggestionCard({
  s, onAccept, onReject, accepting, rejecting,
}: {
  s: SpeakerMatchSuggestion
  onAccept: () => void
  onReject: () => void
  accepting: boolean
  rejecting: boolean
}) {
  const { t } = useLang()
  const [confirming, setConfirming] = useState(false)

  function SpeakerChip({ sp }: { sp: Speaker }) {
    return (
      <div className="flex-1 min-w-0 rounded-md border border-gray-200 bg-gray-50 px-3 py-2">
        <p className="text-sm font-medium text-gray-900 truncate">{sp.display_name}</p>
        <p className="text-xs text-gray-500">
          {sp.appearance_count} {t('speakers.appearances')} · {formatDuration(sp.total_speaking_time)}
        </p>
      </div>
    )
  }

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 space-y-3">
      <div className="flex items-start gap-3">
        <SpeakerChip sp={s.speaker_a} />
        <div className="flex-shrink-0 pt-3 text-gray-400 text-sm">↔</div>
        <SpeakerChip sp={s.speaker_b} />
      </div>
      <div className="flex items-center gap-2">
        <ConfidenceBadge value={s.confidence} />
        {s.reason && (
          <p className="text-xs text-gray-500 flex-1 min-w-0 truncate">{s.reason}</p>
        )}
      </div>
      <div className="flex items-center gap-2 justify-end">
        {confirming ? (
          <>
            <span className="text-xs text-gray-500 mr-1">{t('speakers.confirmMergeInto')} {s.speaker_a.display_name}?</span>
            <button
              onClick={() => { onAccept(); setConfirming(false) }}
              disabled={accepting}
              className="flex items-center gap-1 px-2 py-1 text-xs rounded bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-50"
            >
              <Check className="h-3 w-3" />
              {t('common.confirm')}
            </button>
            <button
              onClick={() => setConfirming(false)}
              className="px-2 py-1 text-xs rounded border border-gray-300 hover:bg-gray-50"
            >
              {t('common.cancel')}
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => setConfirming(true)}
              disabled={accepting || rejecting}
              className="flex items-center gap-1 px-3 py-1 text-xs rounded bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-50"
            >
              {t('speakers.acceptMerge')}
            </button>
            <button
              onClick={onReject}
              disabled={rejecting || accepting}
              className="flex items-center gap-1 px-3 py-1 text-xs rounded border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-50"
            >
              <X className="h-3 w-3" />
              {t('speakers.reject')}
            </button>
          </>
        )}
      </div>
    </div>
  )
}

function SuggestedMergesPanel({ projectId }: { projectId: string }) {
  const { t } = useLang()
  const qc = useQueryClient()
  const [expanded, setExpanded] = useState(true)

  const { data: suggestions = [] } = useQuery({
    queryKey: ['speaker-suggestions', projectId],
    queryFn: () => suggestionsApi.list(projectId || undefined),
    staleTime: 30_000,
  })

  const generateMut = useMutation({
    mutationFn: () => suggestionsApi.generate(projectId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] })
      setTimeout(() => qc.invalidateQueries({ queryKey: ['speaker-suggestions', projectId] }), 3000)
    },
  })

  const acceptMut = useMutation({
    mutationFn: (id: string) => suggestionsApi.accept(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['speakers'] })
      qc.invalidateQueries({ queryKey: ['speaker-suggestions', projectId] })
    },
  })

  const rejectMut = useMutation({
    mutationFn: (id: string) => suggestionsApi.reject(id),
    onSuccess: (_, id) => {
      qc.setQueryData<SpeakerMatchSuggestion[]>(
        ['speaker-suggestions', projectId],
        (prev = []) => prev.filter(s => s.suggestion_id !== id),
      )
    },
  })

  return (
    <div className="rounded-lg border border-gray-200 bg-white">
      <div
        className="flex items-center justify-between px-4 py-3 cursor-pointer select-none"
        onClick={() => setExpanded(e => !e)}
      >
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 text-violet-500" />
          <span className="text-sm font-medium text-gray-800">
            {t('speakers.suggestedMerges')}
            {suggestions.length > 0 && (
              <span className="ml-2 rounded-full bg-violet-100 text-violet-700 px-2 py-0.5 text-xs">
                {suggestions.length}
              </span>
            )}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={e => { e.stopPropagation(); generateMut.mutate() }}
            disabled={generateMut.isPending || !projectId}
            className="flex items-center gap-1.5 px-3 py-1 text-xs rounded-md border border-gray-300 hover:bg-gray-50 disabled:opacity-50"
          >
            <Zap className="h-3 w-3" />
            {generateMut.isPending ? t('speakers.queuing') : t('speakers.runAnalysis')}
          </button>
          {expanded ? <ChevronUp className="h-4 w-4 text-gray-400" /> : <ChevronDown className="h-4 w-4 text-gray-400" />}
        </div>
      </div>

      {expanded && (
        <div className="border-t border-gray-100 p-4 space-y-3">
          {generateMut.isSuccess && (
            <p className="text-xs text-violet-600">{t('speakers.analysisQueued')}</p>
          )}
          {suggestions.length === 0 ? (
            <p className="text-sm text-gray-400 italic">{t('speakers.noSuggestions')}</p>
          ) : (
            suggestions.map(s => (
              <SuggestionCard
                key={s.suggestion_id}
                s={s}
                onAccept={() => acceptMut.mutate(s.suggestion_id)}
                onReject={() => rejectMut.mutate(s.suggestion_id)}
                accepting={acceptMut.isPending && acceptMut.variables === s.suggestion_id}
                rejecting={rejectMut.isPending && rejectMut.variables === s.suggestion_id}
              />
            ))
          )}
        </div>
      )}
    </div>
  )
}

function EditNameModal({ speaker, onClose }: { speaker: Speaker; onClose: () => void }) {
  const { t } = useLang()
  const qc = useQueryClient()
  const [name, setName] = useState(speaker.display_name)

  const mut = useMutation({
    mutationFn: () => speakersApi.rename(speaker.speaker_id, name),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['speakers'] })
      onClose()
    },
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div className="bg-white rounded-lg shadow-lg p-6 w-80 space-y-4">
        <h3 className="font-semibold">{t('speakers.renameModal')}</h3>
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
          onKeyDown={e => e.key === 'Enter' && mut.mutate()}
          autoFocus
        />
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-sm rounded-md border border-gray-300 hover:bg-gray-50">
            {t('common.cancel')}
          </button>
          <button
            onClick={() => mut.mutate()}
            disabled={mut.isPending || !name.trim()}
            className="px-4 py-2 text-sm rounded-md bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-50"
          >
            {t('common.save')}
          </button>
        </div>
      </div>
    </div>
  )
}

function MergeModal({ source, speakers, onClose }: { source: Speaker; speakers: Speaker[]; onClose: () => void }) {
  const { t } = useLang()
  const qc = useQueryClient()
  const [targetId, setTargetId] = useState('')
  const others = speakers.filter(s => s.speaker_id !== source.speaker_id)
  const targetName = others.find(s => s.speaker_id === targetId)?.display_name

  const mut = useMutation({
    mutationFn: () => speakersApi.merge(source.speaker_id, targetId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['speakers'] })
      onClose()
    },
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div className="bg-white rounded-lg shadow-lg p-6 w-96 space-y-4">
        <h3 className="font-semibold">{t('speakers.mergeModal')}</h3>
        <p className="text-sm text-gray-600">
          {t('speakers.confirmMergeInto')} <span className="font-medium">{source.display_name}</span> → {t('speakers.mergeInto')}. {t('speakers.mergeDesc')}
        </p>
        <select
          value={targetId}
          onChange={e => setTargetId(e.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
        >
          <option value="">{t('speakers.mergeTarget')}</option>
          {others.map(s => (
            <option key={s.speaker_id} value={s.speaker_id}>{s.display_name}</option>
          ))}
        </select>
        {targetId && (
          <p className="text-xs text-red-600 bg-red-50 rounded p-2">
            "{source.display_name}" → "{targetName}"
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-sm rounded-md border border-gray-300 hover:bg-gray-50">
            {t('common.cancel')}
          </button>
          <button
            onClick={() => mut.mutate()}
            disabled={mut.isPending || !targetId}
            className="px-4 py-2 text-sm rounded-md bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
          >
            {mut.isPending ? t('speakers.merging') : t('speakers.mergeInto')}
          </button>
        </div>
      </div>
    </div>
  )
}

export function SpeakersPage() {
  const { t } = useLang()
  const qc = useQueryClient()
  const [projectId, setProjectId] = useState('')
  const [editing, setEditing] = useState<Speaker | null>(null)
  const [merging, setMerging] = useState<Speaker | null>(null)

  const ROLE_LABELS: Record<SpeakerRole, string> = {
    host: t('role.host'),
    guest: t('role.guest'),
    unknown: t('role.unknown'),
  }

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: projectsApi.list,
  })

  const { data: speakers = [], isLoading } = useQuery({
    queryKey: ['speakers', projectId],
    queryFn: () => speakersApi.list(projectId || undefined),
  })

  const roleMut = useMutation({
    mutationFn: ({ id, role }: { id: string; role: SpeakerRole }) => speakersApi.setRole(id, role),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['speakers', projectId] }),
  })

  const hostMut = useMutation({
    mutationFn: (id: string) => speakersApi.markHost(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['speakers', projectId] }),
  })

  if (isLoading) return <div className="p-6 text-sm text-gray-500">{t('common.loading')}</div>

  return (
    <div className="p-6 space-y-6">
      {editing && <EditNameModal speaker={editing} onClose={() => setEditing(null)} />}
      {merging && <MergeModal source={merging} speakers={speakers} onClose={() => setMerging(null)} />}

      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">{t('speakers.title')}</h1>
        <select
          value={projectId}
          onChange={e => setProjectId(e.target.value)}
          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
        >
          <option value="">{t('common.allProjects')}</option>
          {projects.map(p => (
            <option key={p.project_id} value={p.project_id}>{p.name}</option>
          ))}
        </select>
      </div>

      {projectId && <SuggestedMergesPanel projectId={projectId} />}

      {speakers.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 p-12 text-center">
          <Users className="mx-auto h-8 w-8 text-gray-400 mb-2" />
          <p className="text-sm text-gray-500">{t('speakers.empty')}</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr className="bg-gray-50">
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('speakers.colName')}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('speakers.colRole')}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('speakers.colHost')}</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {speakers.map((s: Speaker) => (
                <tr key={s.speaker_id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Link to={`/speakers/${s.speaker_id}`} className="text-sm font-medium text-violet-700 hover:underline">
                        {s.display_name}
                      </Link>
                      {s.user_named && <span className="text-xs text-violet-500" title="User-named">✦</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={s.role ?? 'unknown'}
                      onChange={e => roleMut.mutate({ id: s.speaker_id, role: e.target.value as SpeakerRole })}
                      className="rounded border border-gray-300 px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-violet-500"
                    >
                      {(['host', 'guest', 'unknown'] as SpeakerRole[]).map(r => (
                        <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => hostMut.mutate(s.speaker_id)}
                      title={t('speakers.markHost')}
                      className={s.is_host ? 'text-amber-500' : 'text-gray-300 hover:text-amber-400'}
                    >
                      <Star className="h-4 w-4" fill={s.is_host ? 'currentColor' : 'none'} />
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => setMerging(s)}
                        className="text-gray-400 hover:text-gray-700"
                        title={t('speakers.mergeTo')}
                        disabled={speakers.length < 2}
                      >
                        <GitMerge className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setEditing(s)}
                        className="text-gray-400 hover:text-gray-700"
                        title={t('common.rename')}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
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
