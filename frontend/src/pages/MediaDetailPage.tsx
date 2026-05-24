import { useState, useRef, useCallback, useEffect } from 'react'
import { useParams, Link, useSearchParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, RefreshCw, FileText, BarChart2, Zap, Download } from 'lucide-react'
import { mediaApi } from '../api/media'
import { speakersApi } from '../api/speakers'
import { interactionsApi } from '../api/interactions'
import { exportUrl } from '../api/search'
import { StatusBadge } from '../components/StatusBadge'
import type { Utterance, InteractionEvent } from '../types'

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

type Tab = 'transcript' | 'summary' | 'interactions'

export function MediaDetailPage() {
  const { mediaId } = useParams<{ mediaId: string }>()
  const [searchParams] = useSearchParams()
  const qc = useQueryClient()
  const [tab, setTab] = useState<Tab>(() =>
    searchParams.get('tab') === 'interactions' ? 'interactions' : 'transcript'
  )
  const utteranceRefs = useRef<Record<string, HTMLDivElement | null>>({})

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
    queryFn: speakersApi.list,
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

  // Jump to highlighted utterance from search results (?highlight=utteranceId)
  useEffect(() => {
    const highlightId = searchParams.get('highlight')
    if (highlightId && transcript.length > 0) {
      jumpToUtterance(highlightId)
    }
  }, [searchParams, transcript.length, jumpToUtterance])

  if (!media) return <div className="p-6 text-sm text-gray-500">Loading…</div>

  const tabs: { key: Tab; icon: React.ReactNode; label: string }[] = [
    { key: 'transcript', icon: <FileText className="h-4 w-4" />, label: 'Transcript' },
    { key: 'summary', icon: <BarChart2 className="h-4 w-4" />, label: 'Summary' },
    { key: 'interactions', icon: <Zap className="h-4 w-4" />, label: `Interactions${interactions.length > 0 ? ` (${interactions.length})` : ''}` },
  ]

  return (
    <div className="p-6 space-y-6 max-w-4xl">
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
          onClick={() => reprocessMut.mutate()}
          disabled={reprocessMut.isPending}
          className="flex items-center gap-2 rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw className="h-4 w-4" />
          Reprocess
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
            <p className="text-sm text-gray-500">No transcript yet.</p>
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
                Markdown
              </a>
            </div>
          )}
          {!summary ? (
            <p className="text-sm text-gray-500">No summary yet.</p>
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
                  Clip score: {(summary.clip_worthy_score * 10).toFixed(1)}/10 — {summary.clip_worthy_reason}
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
                ? 'No interactions extracted yet.'
                : `${interactions.length} interaction event${interactions.length !== 1 ? 's' : ''} found.`}
            </p>
            <button
              onClick={() => extractMut.mutate()}
              disabled={extractMut.isPending || !['completed', 'interactions_extracted', 'summarized'].includes(media.status)}
              className="flex items-center gap-2 rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50 disabled:opacity-50"
            >
              <Zap className="h-4 w-4" />
              {extractMut.isPending ? 'Extracting…' : 'Re-extract'}
            </button>
          </div>

          {interactions.map((ev: InteractionEvent) => (
            <InteractionCard key={ev.interaction_id} event={ev} onJump={jumpToUtterance} />
          ))}
        </div>
      )}
    </div>
  )
}

function InteractionCard({
  event,
  onJump,
}: {
  event: InteractionEvent
  onJump: (uttId: string) => void
}) {
  const typeLabel = INTERACTION_TYPE_LABELS[event.interaction_type ?? ''] ?? event.interaction_type
  const typeColor = INTERACTION_TYPE_COLORS[event.interaction_type ?? ''] ?? 'bg-gray-100 text-gray-700'
  const clipScore = event.clip_worthy_score !== null
    ? (event.clip_worthy_score * 10).toFixed(1)
    : null

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 space-y-3">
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
        {clipScore && (
          <span className="flex-shrink-0 text-xs text-amber-600 font-medium whitespace-nowrap">
            clip {clipScore}/10
          </span>
        )}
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
