import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, RefreshCw, FileText, BarChart2 } from 'lucide-react'
import { mediaApi } from '../api/media'
import { speakersApi } from '../api/speakers'
import { StatusBadge } from '../components/StatusBadge'
import type { Utterance } from '../types'

function formatTime(secs: number | null) {
  if (secs === null) return '0:00'
  const m = Math.floor(secs / 60)
  const s = Math.floor(secs % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

type Tab = 'transcript' | 'summary'

export function MediaDetailPage() {
  const { mediaId } = useParams<{ mediaId: string }>()
  const qc = useQueryClient()
  const [tab, setTab] = useState<Tab>('transcript')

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

  const { data: speakers = [] } = useQuery({
    queryKey: ['speakers'],
    queryFn: speakersApi.list,
  })

  const reprocessMut = useMutation({
    mutationFn: () => mediaApi.reprocess(mediaId!),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['media', mediaId] })
    },
  })

  const speakerMap = Object.fromEntries(speakers.map(s => [s.speaker_id, s.display_name]))

  function speakerLabel(u: Utterance) {
    if (u.speaker_id && speakerMap[u.speaker_id]) return speakerMap[u.speaker_id]
    return u.local_speaker_label ?? '?'
  }

  if (!media) return <div className="p-6 text-sm text-gray-500">Loading…</div>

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
        {(['transcript', 'summary'] as Tab[]).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              tab === t
                ? 'border-violet-600 text-violet-700'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {t === 'transcript' ? <FileText className="h-4 w-4" /> : <BarChart2 className="h-4 w-4" />}
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'transcript' && (
        <div className="space-y-1">
          {transcript.length === 0 ? (
            <p className="text-sm text-gray-500">No transcript yet.</p>
          ) : (
            transcript.map((u: Utterance) => (
              <div key={u.utterance_id} className="flex gap-3 rounded-md px-3 py-2 hover:bg-gray-50">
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
      )}

      {tab === 'summary' && (
        <div className="space-y-4">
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
    </div>
  )
}
