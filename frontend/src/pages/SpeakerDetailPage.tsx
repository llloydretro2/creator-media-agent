import { useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Star, Pencil, Check, X, Sparkles, Loader, Scissors } from 'lucide-react'
import { speakersApi } from '../api/speakers'
import { mediaApi } from '../api/media'
import { interactionsApi } from '../api/interactions'
import { useLang } from '../i18n'
import type { SpeakerProfile, SpeakerRole } from '../types'

const ROLE_COLORS: Record<SpeakerRole, string> = {  // colors stay static
  host: 'bg-violet-100 text-violet-700',
  guest: 'bg-blue-100 text-blue-700',
  unknown: 'bg-gray-100 text-gray-500',
}

function formatDuration(secs: number | null) {
  if (!secs) return '—'
  const m = Math.floor(secs / 60)
  const s = Math.floor(secs % 60)
  return `${m}m ${s}s`
}

function formatTime(secs: number | null) {
  if (secs === null) return '0:00'
  const m = Math.floor(secs / 60)
  const s = Math.floor(secs % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

export function SpeakerDetailPage() {
  const { speakerId } = useParams<{ speakerId: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()

  const [editingName, setEditingName] = useState(false)
  const [nameInput, setNameInput] = useState('')
  const [notesInput, setNotesInput] = useState<string | null>(null)
  const [splitMode, setSplitMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [confirmSplit, setConfirmSplit] = useState(false)

  const { data: speaker, isLoading } = useQuery({
    queryKey: ['speaker', speakerId],
    queryFn: () => speakersApi.get(speakerId!),
    enabled: !!speakerId,
  })

  const { data: appearances = [] } = useQuery({
    queryKey: ['speaker-appearances', speakerId],
    queryFn: () => speakersApi.appearances(speakerId!),
    enabled: !!speakerId,
  })

  const { data: allMedia = [] } = useQuery({
    queryKey: ['media'],
    queryFn: () => mediaApi.list(),
  })

  const { data: interactions = [] } = useQuery({
    queryKey: ['speaker-interactions', speaker?.display_name],
    queryFn: () => interactionsApi.listByParticipant(speaker!.display_name),
    enabled: !!speaker?.display_name,
  })

  const renameMut = useMutation({
    mutationFn: (name: string) => speakersApi.rename(speakerId!, name),
    onSuccess: (updated) => {
      qc.setQueryData(['speaker', speakerId], updated)
      qc.invalidateQueries({ queryKey: ['speakers'] })
      setEditingName(false)
    },
  })

  const notesMut = useMutation({
    mutationFn: (notes: string) => speakersApi.updateNotes(speakerId!, notes),
    onSuccess: (updated) => {
      qc.setQueryData(['speaker', speakerId], updated)
      setNotesInput(null)
    },
  })

  const profileMut = useMutation({
    mutationFn: () => speakersApi.generateProfile(speakerId!),
    onSuccess: (updated) => {
      qc.setQueryData(['speaker', speakerId], updated)
    },
  })

  const splitMut = useMutation({
    mutationFn: () => speakersApi.split(speakerId!, Array.from(selectedIds)),
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ['speakers'] })
      navigate(`/speakers/${result.new_speaker.speaker_id}`)
    },
  })

  function toggleAppearance(id: string) {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }

  const parsedProfile = (() => {
    if (!speaker?.ai_profile) return null
    try { return JSON.parse(speaker.ai_profile) as SpeakerProfile } catch { return null }
  })()

  const mediaMap = Object.fromEntries(allMedia.map(m => [m.media_id, m.file_name]))

  const { t } = useLang()
  const ROLE_LABELS: Record<SpeakerRole, string> = {
    host: t('role.host'),
    guest: t('role.guest'),
    unknown: t('role.unknown'),
  }

  if (isLoading || !speaker) return <div className="p-6 text-sm text-gray-500">{t('common.loading')}</div>

  const role = (speaker.role ?? 'unknown') as SpeakerRole

  return (
    <div className="p-6 space-y-8 max-w-3xl">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/speakers')} className="text-gray-400 hover:text-gray-700">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <span className="text-sm text-gray-400">{t('speakerDetail.back')}</span>
      </div>

      {/* Header */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            {editingName ? (
              <div className="flex items-center gap-2">
                <input
                  value={nameInput}
                  onChange={e => setNameInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && nameInput.trim()) renameMut.mutate(nameInput.trim())
                    if (e.key === 'Escape') setEditingName(false)
                  }}
                  autoFocus
                  className="text-xl font-semibold rounded border border-gray-300 px-2 py-1 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
                <button
                  onClick={() => nameInput.trim() && renameMut.mutate(nameInput.trim())}
                  disabled={renameMut.isPending || !nameInput.trim()}
                  className="p-1 text-green-600 hover:text-green-700 disabled:opacity-50"
                >
                  <Check className="h-5 w-5" />
                </button>
                <button onClick={() => setEditingName(false)} className="p-1 text-gray-400 hover:text-gray-600">
                  <X className="h-5 w-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-semibold text-gray-900">{speaker.display_name}</h1>
                {speaker.is_host && <Star className="h-4 w-4 text-amber-500 fill-amber-400" />}
                <button
                  onClick={() => { setNameInput(speaker.display_name); setEditingName(true) }}
                  className="p-1 text-gray-400 hover:text-gray-600"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            <div className="flex items-center gap-2">
              <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${ROLE_COLORS[role]}`}>
                {ROLE_LABELS[role]}
              </span>
            </div>
          </div>
          <div className="flex gap-6 text-center">
            <div>
              <p className="text-2xl font-semibold text-gray-900">{speaker.appearance_count}</p>
              <p className="text-xs text-gray-500">{t('speakerDetail.appearances')}</p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-gray-900">{formatDuration(speaker.total_speaking_time)}</p>
              <p className="text-xs text-gray-500">{t('speakerDetail.speakingTime')}</p>
            </div>
          </div>
        </div>

        {/* Notes */}
        <div className="pt-2 border-t border-gray-100">
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-medium text-gray-500">{t('speakerDetail.notes')}</label>
            {notesInput === null && (
              <button
                onClick={() => setNotesInput(speaker.notes ?? '')}
                className="text-xs text-violet-600 hover:underline"
              >
                {t('common.edit')}
              </button>
            )}
          </div>
          {notesInput !== null ? (
            <div className="space-y-2">
              <textarea
                rows={3}
                value={notesInput}
                onChange={e => setNotesInput(e.target.value)}
                placeholder={t('speakerDetail.notesPh')}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => setNotesInput(null)}
                  className="px-3 py-1 text-sm rounded border border-gray-300 hover:bg-gray-50"
                >
                  {t('common.cancel')}
                </button>
                <button
                  onClick={() => notesMut.mutate(notesInput)}
                  disabled={notesMut.isPending}
                  className="px-3 py-1 text-sm rounded bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-50"
                >
                  {t('common.save')}
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-600">
              {speaker.notes || <span className="text-gray-400 italic">{t('speakerDetail.noNotes')}</span>}
            </p>
          )}
        </div>
      </div>

      {/* AI Profile */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-500">{t('speakerDetail.aiProfile')}</h2>
          <button
            onClick={() => profileMut.mutate()}
            disabled={profileMut.isPending}
            className="flex items-center gap-1.5 text-xs text-violet-600 hover:text-violet-700 disabled:opacity-50"
          >
            {profileMut.isPending
              ? <Loader className="h-3.5 w-3.5 animate-spin" />
              : <Sparkles className="h-3.5 w-3.5" />}
            {parsedProfile ? t('speakerDetail.regenerate') : t('speakerDetail.generate')}
          </button>
        </div>
        {profileMut.isError && (
          <p className="text-xs text-red-600">{(profileMut.error as Error).message}</p>
        )}
        {parsedProfile ? (
          <div className="rounded-lg border border-violet-100 bg-violet-50 p-4 space-y-3">
            {parsedProfile.bio && (
              <p className="text-sm text-gray-800">{parsedProfile.bio}</p>
            )}
            {parsedProfile.communication_style && (
              <p className="text-xs text-gray-600 italic">{parsedProfile.communication_style}</p>
            )}
            {parsedProfile.common_topics.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {parsedProfile.common_topics.map(t => (
                  <span key={t} className="rounded-full bg-violet-100 text-violet-700 px-2.5 py-0.5 text-xs">
                    {t}
                  </span>
                ))}
              </div>
            )}
            {parsedProfile.notable_traits && (
              <p className="text-xs text-gray-500">{parsedProfile.notable_traits}</p>
            )}
          </div>
        ) : !profileMut.isPending && (
          <p className="text-sm text-gray-400 italic">{t('speakerDetail.noProfile')}</p>
        )}
      </section>

      {/* Appearances */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-500">
            {t('speakerDetail.appearancesSection')} ({appearances.length})
          </h2>
          {appearances.length > 1 && (
            <div className="flex items-center gap-2">
              {splitMode && selectedIds.size > 0 && (
                confirmSplit ? (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => splitMut.mutate()}
                      disabled={splitMut.isPending}
                      className="px-2 py-1 text-xs rounded bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
                    >
                      {t('speakerDetail.confirmSplit')}
                    </button>
                    <button
                      onClick={() => setConfirmSplit(false)}
                      className="px-2 py-1 text-xs rounded border border-gray-300 hover:bg-gray-50"
                    >
                      {t('common.cancel')}
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmSplit(true)}
                    className="flex items-center gap-1 text-xs text-red-600 hover:text-red-700 font-medium"
                  >
                    <Scissors className="h-3.5 w-3.5" />
                    {t('speakerDetail.splitSelected')} ({selectedIds.size})
                  </button>
                )
              )}
              <button
                onClick={() => { setSplitMode(!splitMode); setSelectedIds(new Set()); setConfirmSplit(false) }}
                className={`text-xs ${splitMode ? 'text-gray-500 hover:text-gray-700' : 'text-violet-600 hover:text-violet-700'}`}
              >
                {splitMode ? t('common.cancel') : t('speakerDetail.selectToSplit')}
              </button>
            </div>
          )}
        </div>
        {appearances.length === 0 ? (
          <p className="text-sm text-gray-500">{t('speakerDetail.noAppearances')}</p>
        ) : (
          <div className="rounded-lg border border-gray-200 bg-white divide-y divide-gray-100">
            {appearances.map(a => (
              <div
                key={a.appearance_id}
                onClick={() => splitMode && toggleAppearance(a.appearance_id)}
                className={`flex items-center justify-between px-4 py-3 ${splitMode ? 'cursor-pointer hover:bg-gray-50' : ''} ${selectedIds.has(a.appearance_id) ? 'bg-red-50' : ''}`}
              >
                {splitMode && (
                  <input
                    type="checkbox"
                    checked={selectedIds.has(a.appearance_id)}
                    onChange={() => toggleAppearance(a.appearance_id)}
                    onClick={e => e.stopPropagation()}
                    className="mr-3 h-4 w-4 rounded border-gray-300 text-violet-600 flex-shrink-0"
                  />
                )}
                <Link
                  to={`/media/${a.media_id}`}
                  onClick={e => splitMode && e.preventDefault()}
                  className="text-sm text-violet-700 hover:underline font-medium truncate max-w-xs"
                >
                  {a.media_id ? (mediaMap[a.media_id] ?? a.media_id) : '—'}
                </Link>
                <div className="flex items-center gap-4 flex-shrink-0 text-xs text-gray-500">
                  {a.speaking_time !== null && (
                    <span>{formatDuration(a.speaking_time)}</span>
                  )}
                  {a.match_confidence !== null && (
                    <span className="text-gray-400">{(a.match_confidence * 100).toFixed(0)}% match</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent interactions */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-500">
          {t('speakerDetail.recentInteractions')}
        </h2>
        {interactions.length === 0 ? (
          <p className="text-sm text-gray-500">{t('speakerDetail.noInteractions')}</p>
        ) : (
          <div className="space-y-2">
            {interactions.map(ev => (
              <div key={ev.interaction_id} className="rounded-lg border border-gray-200 bg-white p-4 space-y-1">
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <span className="font-medium text-gray-700">{ev.interaction_type}</span>
                  <span>·</span>
                  <Link
                    to={`/media/${ev.media_id}?tab=interactions`}
                    className="text-violet-600 hover:underline truncate max-w-xs"
                  >
                    {ev.media_id ? (mediaMap[ev.media_id] ?? ev.media_id) : '—'}
                  </Link>
                  <span>·</span>
                  <span>{formatTime(ev.start_time)}</span>
                </div>
                {ev.summary && <p className="text-sm text-gray-800">{ev.summary}</p>}
                {ev.participants.length > 0 && (
                  <p className="text-xs text-violet-700">{ev.participants.join(' · ')}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
