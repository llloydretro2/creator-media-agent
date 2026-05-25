import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Sparkles, Star } from 'lucide-react'
import { mediaApi } from '../api/media'
import { useLang } from '../i18n'
import type { MediaFile } from '../types'

function ScoreBadge({ score }: { score: number }) {
  const pct = Math.round(score * 10 * 10) / 10
  const color =
    score >= 0.8 ? 'bg-amber-100 text-amber-700 border-amber-200' :
    score >= 0.6 ? 'bg-orange-50 text-orange-700 border-orange-200' :
    'bg-gray-100 text-gray-600 border-gray-200'
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${color}`}>
      <Star className="h-3 w-3" fill="currentColor" />
      {pct}/10
    </span>
  )
}

function parseTags(raw: string | null): string[] {
  if (!raw) return []
  try { return JSON.parse(raw) as string[] } catch { return [] }
}

export function HighlightsPage() {
  const { t, lang } = useLang()
  const [threshold, setThreshold] = useState(0.6)

  const { data: media = [], isLoading } = useQuery({
    queryKey: ['highlights', threshold],
    queryFn: () => mediaApi.list(undefined, 'clip_score_desc', threshold),
  })

  return (
    <div className="p-6 space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-amber-500" />
          <h1 className="text-xl font-semibold">{t('highlights.title')}</h1>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-sm text-gray-500">{t('highlights.minScore')}</label>
          <input
            type="range"
            min={0.3}
            max={0.9}
            step={0.05}
            value={threshold}
            onChange={e => setThreshold(parseFloat(e.target.value))}
            className="w-28 accent-amber-500"
          />
          <span className="text-sm font-medium text-gray-700 w-10 text-right">
            {Math.round(threshold * 10 * 10) / 10}/10
          </span>
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-gray-500">{t('common.loading')}</p>
      ) : media.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 p-16 text-center space-y-2">
          <Sparkles className="mx-auto h-8 w-8 text-gray-300" />
          <p className="text-sm text-gray-500">{t('highlights.empty')}</p>
          <p className="text-xs text-gray-400">{t('highlights.emptyHint')}</p>
        </div>
      ) : (
        <>
          <p className="text-xs text-gray-400">
            {lang === 'zh'
              ? `${media.length} ${t('highlights.above')}`
              : `${media.length} ${t('highlights.file')}${media.length !== 1 ? 's' : ''} ${t('highlights.above')}`
            }
          </p>
          <div className="grid gap-4">
            {media.map((m: MediaFile) => (
              <HighlightCard key={m.media_id} media={m} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function HighlightCard({ media }: { media: MediaFile }) {
  const { data: summary } = useQuery({
    queryKey: ['summary', media.media_id],
    queryFn: () => mediaApi.summary(media.media_id),
    retry: false,
    staleTime: 60_000,
  })

  const tags = parseTags(summary?.tags ?? null)

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-5 space-y-3 hover:border-amber-200 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <Link
          to={`/media/${media.media_id}`}
          className="text-base font-medium text-violet-700 hover:underline leading-snug"
        >
          {summary?.title || media.file_name}
        </Link>
        {summary?.clip_worthy_score !== null && summary?.clip_worthy_score !== undefined && (
          <ScoreBadge score={summary.clip_worthy_score} />
        )}
      </div>

      {summary?.short_summary && (
        <p className="text-sm text-gray-700">{summary.short_summary}</p>
      )}

      {summary?.clip_worthy_reason && (
        <p className="text-xs text-amber-700 italic">{summary.clip_worthy_reason}</p>
      )}

      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {tags.map(tag => (
            <span key={tag} className="rounded-full bg-gray-100 text-gray-600 px-2 py-0.5 text-xs">
              {tag}
            </span>
          ))}
        </div>
      )}

      <p className="text-xs text-gray-400">{media.file_name}</p>
    </div>
  )
}
