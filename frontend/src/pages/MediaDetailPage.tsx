import { useState, useRef, useCallback, useEffect } from 'react'
import { useParams, Link, useSearchParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, RefreshCw, RotateCcw, FileText, BarChart2, Zap, Download, Pencil, Trash2 } from 'lucide-react'
import { mediaApi } from '../api/media'
import { speakersApi } from '../api/speakers'
import { interactionsApi } from '../api/interactions'
import { exportUrl } from '../api/search'
import { StatusBadge } from '../components/StatusBadge'
import { useLang } from '../i18n'
import type { Utterance, InteractionEvent, InteractionUpdate } from '../types'

function formatTime(secs: number | null) {
  if (secs === null) return '0:00'
  const m = Math.floor(secs / 60)
  const s = Math.floor(secs % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

const INTERACTION_TYPE_LABELS: Record<string, string> = {
  question_answer: 'Q&A',
  debate: '辩论',
  agreement: '认同',
  disagreement: '分歧',
  joke_reaction: '搞笑',
  advice: '建议',
  storytelling: '叙事',
  announcement: '宣布',
  callout: '点名',
  hype_moment: '高燃时刻',
}

const INTERACTION_TYPE_COLORS: Record<string, string> = {
  question_answer: 'bg-blue-50 text-blue-700',
  debate: 'bg-orange-50 text-orange-700',
  agreement: 'bg-green-50 text-green-700',
  disagreement: 'bg-red-50 text-red-700',
  joke_reaction: 'bg-yellow-50 text-yellow-700',
  advice: 'bg-indigo-50 text-indigo-700',
  storytelling: 'bg-purple-50 text-purple-700',
  announcement: 'bg-cyan-50 text-cyan-700',
  callout: 'bg-pink-50 text-pink-700',
  hype_moment: 'bg-amber-50 text-amber-700',
}

const TONE_OPTIONS = ['positive', 'neutral', 'negative', 'tense', 'playful']

type Tab = 'transcript' | 'summary' | 'interactions'

function EditInteractionModal({
  event,
  onClose,
}: {
  event: InteractionEvent
  onClose: () => void
}) {
  const { t } = useLang()
  const qc = useQueryClient()
  const [form, setForm] = useState<InteractionUpdate>({
    topic: event.topic ?? '',
    summary: event.summary ?? '',
    tone: event.tone ?? '',
    clip_worthy_score: event.clip_worthy_score ?? undefined,
  })

  const mut = useMutation({
    mutationFn: () => interactionsApi.update(event.interaction_id, {
      topic: form.topic || undefined,
      summary: form.summary || undefined,
      tone: form.tone || undefined,
      clip_worthy_score: form.clip_worthy_score,
    }),
    onSuccess: (updated) => {
      qc.setQueryData<InteractionEvent[]>(
        ['interactions', event.media_id],
        (prev = []) => prev.map(e => e.interaction_id === updated.interaction_id ? updated : e),
      )
      onClose()
    },
  })

  const inputCls = 'w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div className="bg-white rounded-lg shadow-lg p-6 w-[28rem] space-y-4">
        <h3 className="font-semibold">{t('media.editInteraction')}</h3>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-gray-500 mb-1 block">{t('media.topic')}</label>
            <input
              value={form.topic ?? ''}
              onChange={e => setForm(f => ({ ...f, topic: e.target.value }))}
              className={inputCls}
            />
          </div>
          <div>
            <label className="text-xs text-gray-500 mb-1 block">{t('media.summary')}</label>
            <textarea
              rows={3}
              value={form.summary ?? ''}
              onChange={e => setForm(f => ({ ...f, summary: e.target.value }))}
              className={inputCls}
            />
          </div>
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="text-xs text-gray-500 mb-1 block">{t('media.tone')}</label>
              <select
                value={form.tone ?? ''}
                onChange={e => setForm(f => ({ ...f, tone: e.target.value }))}
                className={inputCls}
              >
                <option value="">—</option>
                {TONE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="w-28">
              <label className="text-xs text-gray-500 mb-1 block">{t('media.clipScoreInput')}</label>
              <input
                type="number"
                min={0}
                max={10}
                step={0.1}
                value={form.clip_worthy_score ?? ''}
                onChange={e => setForm(f => ({ ...f, clip_worthy_score: e.target.value ? parseFloat(e.target.value) : undefined }))}
                className={inputCls}
              />
            </div>
          </div>
        </div>
        {mut.isError && (
          <p className="text-sm text-red-600">{(mut.error as Error).message}</p>
        )}
        <div className="flex justify-end gap-2 pt-1">
          <button onClick={onClose} className="px-4 py-2 text-sm rounded-md border border-gray-300 hover:bg-gray-50">
            {t('common.cancel')}
          </button>
          <button
            onClick={() => mut.mutate()}
            disabled={mut.isPending}
            className="px-4 py-2 text-sm rounded-md bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-50"
          >
            {t('common.save')}
          </button>
        </div>
      </div>
    </div>
  )
}

export function MediaDetailPage() {
  const { mediaId } = useParams<{ mediaId: string }>()
  const [searchParams] = useSearchParams()
  const qc = useQueryClient()
  const [tab, setTab] = useState<Tab>(() =>
    searchParams.get('tab') === 'interactions' ? 'interactions' : 'transcript'
  )
  const [editingInteraction, setEditingInteraction] = useState<InteractionEvent | null>(null)
  const utteranceRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const notesInitialized = useRef(false)
  const [notes, setNotes] = useState('')

  const { data: media } = useQuery({
    queryKey: ['media', mediaId],
    queryFn: () => mediaApi.get(mediaId!),
    refetchInterval: 5000,
  })

  const { data: transcript = [] } = useQuery({
    queryKey: ['transcript', mediaId],
    queryFn: () => mediaApi.transcript(mediaId!),
    enabled: !!mediaId,
  })

  const { data: summary } = useQuery({
    queryKey: ['summary', mediaId],
    queryFn: () => mediaApi.summary(mediaId!),
    enabled: !!mediaId,
    retry: false,
  })

  const { data: interactions = [] } = useQuery({
    queryKey: ['interactions', mediaId],
    queryFn: () => interactionsApi.list(mediaId!),
    enabled: !!mediaId,
    retry: false,
  })

  const { data: speakers = [] } = useQuery({
    queryKey: ['speakers'],
    queryFn: () => speakersApi.list(),
  })

  const reprocessMut = useMutation({
    mutationFn: () => mediaApi.reprocess(mediaId!),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['media', mediaId] }),
  })

  const extractMut = useMutation({
    mutationFn: () => interactionsApi.extract(mediaId!),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['media', mediaId] })
      qc.invalidateQueries({ queryKey: ['interactions', mediaId] })
    },
  })

  const deleteInteractionMut = useMutation({
    mutationFn: (id: string) => interactionsApi.remove(id),
    onSuccess: (_, id) => {
      qc.setQueryData<InteractionEvent[]>(
        ['interactions', mediaId],
        (prev = []) => prev.filter(e => e.interaction_id !== id),
      )
    },
  })

  const resummarizeMut = useMutation({
    mutationFn: () => mediaApi.resummarize(mediaId!),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['media', mediaId] }),
  })

  const updateNotesMut = useMutation({
    mutationFn: (n: string) => mediaApi.updateNotes(mediaId!, n),
    onSuccess: (updated) => qc.setQueryData(['media', mediaId], updated),
  })

  const speakerMap = Object.fromEntries(speakers.map(s => [s.speaker_id, s.display_name]))

  function speakerLabel(u: Utterance) {
    if (u.speaker_id && speakerMap[u.speaker_id]) return speakerMap[u.speaker_id]
    return u.local_speaker_label ?? '?'
  }

  const jumpToUtterance = useCallback((uttId: string) => {
    setTab('transcript')
    setTimeout(() => {
      const el = utteranceRefs.current[uttId]
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        el.classList.add('bg-amber-50')
        setTimeout(() => el.classList.remove('bg-amber-50'), 1500)
      }
    }, 80)
  }, [])

  useEffect(() => {
    const highlightId = searchParams.get('highlight')
    if (highlightId && transcript.length > 0) {
      jumpToUtterance(highlightId)
    }
  }, [searchParams, transcript.length, jumpToUtterance])

  useEffect(() => {
    if (media && !notesInitialized.current) {
      setNotes(media.user_notes ?? '')
      notesInitialized.current = true
    }
  }, [media])

  const { t } = useLang()

  if (!media) return <div className="p-6 text-sm text-gray-500">{t('common.loading')}</div>

  const tabs: { key: Tab; icon: React.ReactNode; label: string }[] = [
    { key: 'transcript',   icon: <FileText className="h-4 w-4" />, label: t('media.tabTranscript') },
    { key: 'summary',      icon: <BarChart2 className="h-4 w-4" />, label: t('media.tabSummary') },
    { key: 'interactions', icon: <Zap className="h-4 w-4" />, label: `${t('media.tabInteractions')}${interactions.length > 0 ? ` (${interactions.length})` : ''}` },
  ]

  return (
    <div className="p-6 space-y-6 max-w-4xl">
      {editingInteraction && (
        <EditInteractionModal event={editingInteraction} onClose={() => setEditingInteraction(null)} />
      )}

      <div className="flex items-center gap-3">
        <Link to="/library" className="text-gray-400 hover:text-gray-700">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-semibold truncate">{media.file_name}</h1>
          <p className="text-xs text-gray-500 truncate">{media.file_path}</p>
        </div>
        <StatusBadge status={media.status} />
        <button
          onClick={() => resummarizeMut.mutate()}
          disabled={resummarizeMut.isPending || !['speaker_matched', 'summarized', 'interactions_extracted', 'completed', 'failed'].includes(media.status)}
          title={t('media.resummarize')}
          className="flex items-center gap-2 rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50 disabled:opacity-50"
        >
          <RotateCcw className="h-4 w-4" />
          {t('media.resummarize')}
        </button>
        <button
          onClick={() => reprocessMut.mutate()}
          disabled={reprocessMut.isPending}
          className="flex items-center gap-2 rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw className="h-4 w-4" />
          {t('common.reprocess')}
        </button>
      </div>

      {media.error_message && (
        <div className="rounded-md bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          {media.error_message}
        </div>
      )}

      <div className="flex border-b border-gray-200 gap-1">
        {tabs.map(({ key, icon, label }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              tab === key
                ? 'border-violet-600 text-violet-700'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {icon}
            {label}
          </button>
        ))}
      </div>

      {tab === 'transcript' && (
        <div className="space-y-3">
          {transcript.length > 0 && (
            <div className="flex gap-2 justify-end">
              {(['txt', 'srt', 'json'] as const).map(fmt => (
                <a
                  key={fmt}
                  href={exportUrl.transcript(mediaId!, fmt)}
                  download
                  className="flex items-center gap-1.5 rounded border border-gray-300 px-3 py-1 text-xs text-gray-600 hover:bg-gray-50"
                >
                  <Download className="h-3 w-3" />
                  {fmt.toUpperCase()}
                </a>
              ))}
            </div>
          )}
          <div className="space-y-0.5">
          {transcript.length === 0 ? (
            <p className="text-sm text-gray-500">{t('common.noTranscript')}</p>
          ) : (
            transcript.map((u: Utterance) => (
              <div
                key={u.utterance_id}
                id={u.utterance_id}
                ref={el => { utteranceRefs.current[u.utterance_id] = el }}
                className="flex gap-3 rounded-md px-3 py-2 hover:bg-gray-50 transition-colors"
              >
                <span className="w-10 flex-shrink-0 text-xs text-gray-400 pt-0.5">
                  {formatTime(u.start_time)}
                </span>
                <span className="w-28 flex-shrink-0 text-xs font-medium text-violet-700 truncate pt-0.5">
                  {speakerLabel(u)}
                </span>
                <span className="text-sm text-gray-800">{u.raw_text}</span>
              </div>
            ))
          )}
          </div>
        </div>
      )}

      {tab === 'summary' && (
        <div className="space-y-4">
          {summary && (
            <div className="flex justify-end">
              <a
                href={exportUrl.summary(mediaId!)}
                download
                className="flex items-center gap-1.5 rounded border border-gray-300 px-3 py-1 text-xs text-gray-600 hover:bg-gray-50"
              >
                <Download className="h-3 w-3" />
                {t('media.markdown')}
              </a>
            </div>
          )}
          {!summary ? (
            <p className="text-sm text-gray-500">{t('common.noSummary')}</p>
          ) : (
            <>
              {summary.title && <h2 className="text-lg font-semibold">{summary.title}</h2>}
              {summary.short_summary && (
                <p className="text-sm text-gray-700">{summary.short_summary}</p>
              )}
              {summary.detailed_summary && (
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm text-gray-700 whitespace-pre-wrap">
                  {summary.detailed_summary}
                </div>
              )}
              {summary.tags && (
                <div className="flex flex-wrap gap-2">
                  {JSON.parse(summary.tags).map((t: string) => (
                    <span key={t} className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs text-violet-700">
                      {t}
                    </span>
                  ))}
                </div>
              )}
              {summary.clip_worthy_score !== null && (
                <p className="text-xs text-gray-500">
                  {t('media.clipScore')}: {(summary.clip_worthy_score * 10).toFixed(1)}/10 — {summary.clip_worthy_reason}
                </p>
              )}
            </>
          )}
        </div>
      )}

      {tab === 'interactions' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">
              {interactions.length === 0
                ? t('media.noInteractions')
                : `${interactions.length} ${t('media.interactionCount')}`}
            </p>
            <button
              onClick={() => extractMut.mutate()}
              disabled={extractMut.isPending || !['completed', 'interactions_extracted', 'summarized'].includes(media.status)}
              className="flex items-center gap-2 rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50 disabled:opacity-50"
            >
              <Zap className="h-4 w-4" />
              {extractMut.isPending ? t('media.extracting') : t('media.reextract')}
            </button>
          </div>

          {interactions.map((ev: InteractionEvent) => (
            <InteractionCard
              key={ev.interaction_id}
              event={ev}
              onJump={jumpToUtterance}
              onEdit={() => setEditingInteraction(ev)}
              onDelete={() => deleteInteractionMut.mutate(ev.interaction_id)}
              deleting={deleteInteractionMut.isPending && deleteInteractionMut.variables === ev.interaction_id}
            />
          ))}
        </div>
      )}

      <div className="border-t border-gray-200 pt-4">
        <label className="text-xs font-medium text-gray-500 block mb-1.5">{t('media.notes')}</label>
        <textarea
          rows={3}
          value={notes}
          onChange={e => setNotes(e.target.value)}
          onBlur={() => {
            if (notes !== (media.user_notes ?? '')) updateNotesMut.mutate(notes)
          }}
          placeholder={t('media.notesPlaceholder')}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none"
        />
        {updateNotesMut.isPending && (
          <p className="text-xs text-gray-400 mt-1">{t('common.saving')}</p>
        )}
      </div>
    </div>
  )
}

function InteractionCard({
  event,
  onJump,
  onEdit,
  onDelete,
  deleting,
}: {
  event: InteractionEvent
  onJump: (uttId: string) => void
  onEdit: () => void
  onDelete: () => void
  deleting: boolean
}) {
  const { t } = useLang()
  const [confirmDel, setConfirmDel] = useState(false)
  const typeLabel = INTERACTION_TYPE_LABELS[event.interaction_type ?? ''] ?? event.interaction_type
  const typeColor = INTERACTION_TYPE_COLORS[event.interaction_type ?? ''] ?? 'bg-gray-100 text-gray-700'
  const clipScore = event.clip_worthy_score !== null
    ? (event.clip_worthy_score * 10).toFixed(1)
    : null

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 space-y-3 group">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${typeColor}`}>
            {typeLabel}
          </span>
          <span className="text-xs text-gray-500">
            {formatTime(event.start_time)} – {formatTime(event.end_time)}
          </span>
          {event.participants.length > 0 && (
            <span className="text-xs text-violet-700 font-medium">
              {event.participants.join(' · ')}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {clipScore && (
            <span className="text-xs text-amber-600 font-medium whitespace-nowrap">
              {t('media.clipScore')} {clipScore}/10
            </span>
          )}
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={onEdit}
              title="Edit"
              className="p-1 text-gray-400 hover:text-gray-700 rounded"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            {confirmDel ? (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => { onDelete(); setConfirmDel(false) }}
                  disabled={deleting}
                  className="px-2 py-0.5 text-xs rounded bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {t('common.confirm')}
                </button>
                <button
                  onClick={() => setConfirmDel(false)}
                  className="px-2 py-0.5 text-xs rounded border border-gray-300 hover:bg-gray-50"
                >
                  {t('common.cancel')}
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmDel(true)}
                title="Delete"
                className="p-1 text-gray-400 hover:text-red-600 rounded"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {event.topic && (
        <div className="flex gap-2 text-xs text-gray-500">
          <span className="font-medium text-gray-700">话题</span>
          <span>{event.topic}</span>
          {event.tone && (
            <>
              <span>·</span>
              <span className="italic">{event.tone}</span>
            </>
          )}
        </div>
      )}

      {event.summary && (
        <p className="text-sm text-gray-800">{event.summary}</p>
      )}

      {event.evidence_text && (
        <blockquote className="border-l-2 border-gray-300 pl-3 text-xs text-gray-500 italic">
          {event.evidence_text}
        </blockquote>
      )}

      {event.evidence_utterance_ids.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {event.evidence_utterance_ids.map(uttId => (
            <button
              key={uttId}
              onClick={() => onJump(uttId)}
              className="text-xs text-violet-600 hover:underline"
            >
              → 跳转到时间点
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
