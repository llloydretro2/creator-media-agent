import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Search, FileText, Film, Users, Zap } from 'lucide-react'
import { searchApi } from '../api/search'
import { speakersApi } from '../api/speakers'
import { useLang } from '../i18n'
import type { SearchResult, SearchResultType } from '../types'

type TypeFilter = 'all' | SearchResultType

function highlight(text: string, q: string) {
  if (!q || q.length < 2) return <>{text}</>
  const regex = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi')
  const parts = text.split(regex)
  return (
    <>
      {parts.map((part, i) =>
        regex.test(part) ? (
          <mark key={i} className="bg-yellow-200 text-yellow-900 rounded-sm px-0.5">{part}</mark>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  )
}

export function SearchPage() {
  const { t } = useLang()
  const navigate = useNavigate()
  const [input, setInput] = useState('')
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [speakerId, setSpeakerId] = useState<string>('')
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const CATEGORY_META: Record<SearchResultType, { label: string; icon: React.ReactNode; color: string }> = {
    transcript:  { label: t('search.transcript'),  icon: <FileText className="h-3.5 w-3.5" />, color: 'text-indigo-600' },
    media:       { label: t('search.media'),       icon: <Film className="h-3.5 w-3.5" />,     color: 'text-violet-600' },
    speaker:     { label: t('search.speaker'),     icon: <Users className="h-3.5 w-3.5" />,    color: 'text-blue-600' },
    interaction: { label: t('search.interaction'), icon: <Zap className="h-3.5 w-3.5" />,     color: 'text-amber-600' },
  }

  const TYPE_CHIPS: { key: TypeFilter; label: string; icon: React.ReactNode }[] = [
    { key: 'all',         label: t('search.all'),         icon: null },
    { key: 'transcript',  label: t('search.transcript'),  icon: <FileText className="h-3.5 w-3.5" /> },
    { key: 'media',       label: t('search.media'),       icon: <Film className="h-3.5 w-3.5" /> },
    { key: 'speaker',     label: t('search.speaker'),     icon: <Users className="h-3.5 w-3.5" /> },
    { key: 'interaction', label: t('search.interaction'), icon: <Zap className="h-3.5 w-3.5" /> },
  ]

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (input.trim().length < 2) {
      setQuery('')
      return
    }
    debounceRef.current = setTimeout(() => setQuery(input.trim()), 300)
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [input])

  const activeType = typeFilter === 'all' ? undefined : typeFilter
  const activeSpeakerId = typeFilter === 'transcript' && speakerId ? speakerId : undefined

  const { data, isFetching } = useQuery({
    queryKey: ['search', query, typeFilter, speakerId],
    queryFn: () => searchApi.search(query, 50, activeType, activeSpeakerId),
    enabled: query.length >= 2,
    staleTime: 30_000,
  })

  const { data: speakers = [] } = useQuery({
    queryKey: ['speakers'],
    queryFn: () => speakersApi.list(),
    enabled: typeFilter === 'transcript',
  })

  const countByType = (type: SearchResultType) =>
    (data?.results ?? []).filter(r => r.type === type).length

  const displayedResults = (data?.results ?? []).filter(r =>
    typeFilter === 'all' || r.type === typeFilter,
  )

  const groupedByType = (type: SearchResultType) =>
    displayedResults.filter(r => r.type === type)

  function handleClick(result: SearchResult) {
    if (result.type === 'speaker') {
      navigate('/speakers')
      return
    }
    if (!result.media_id) return
    if (result.type === 'transcript' && result.utterance_id) {
      navigate(`/media/${result.media_id}?highlight=${result.utterance_id}`)
    } else if (result.type === 'interaction') {
      navigate(`/media/${result.media_id}?tab=interactions`)
    } else {
      navigate(`/media/${result.media_id}`)
    }
  }

  const chipCls = (active: boolean) =>
    `flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium cursor-pointer transition-colors ${
      active ? 'bg-violet-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
    }`

  const categories: SearchResultType[] = ['transcript', 'media', 'speaker', 'interaction']
  const shownCategories = typeFilter === 'all' ? categories : [typeFilter as SearchResultType]

  return (
    <div className="p-6 space-y-6 max-w-3xl">
      <h1 className="text-xl font-semibold">{t('search.title')}</h1>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <input
          autoFocus
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder={t('search.placeholder')}
          className="w-full rounded-lg border border-gray-300 pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
        />
        {isFetching && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin rounded-full border-2 border-violet-400 border-t-transparent" />
        )}
      </div>

      {/* Type filter chips */}
      <div className="flex flex-wrap items-center gap-2">
        {TYPE_CHIPS.map(chip => {
          const count = chip.key === 'all'
            ? (data?.total ?? 0)
            : countByType(chip.key as SearchResultType)
          const active = typeFilter === chip.key
          return (
            <button
              key={chip.key}
              onClick={() => { setTypeFilter(chip.key); if (chip.key !== 'transcript') setSpeakerId('') }}
              className={chipCls(active)}
            >
              {chip.icon}
              {chip.label}
              {data && count > 0 && (
                <span className={`ml-0.5 ${active ? 'text-violet-200' : 'text-gray-400'}`}>
                  {count}
                </span>
              )}
            </button>
          )
        })}

        {typeFilter === 'transcript' && speakers.length > 0 && (
          <select
            value={speakerId}
            onChange={e => setSpeakerId(e.target.value)}
            className="rounded-full border border-gray-300 px-3 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-violet-500"
          >
            <option value="">{t('search.allSpeakers')}</option>
            {speakers.map(s => (
              <option key={s.speaker_id} value={s.speaker_id}>{s.display_name}</option>
            ))}
          </select>
        )}
      </div>

      {!query && (
        <p className="text-sm text-gray-400">{t('search.hint')}</p>
      )}

      {query && data && displayedResults.length === 0 && !isFetching && (
        <p className="text-sm text-gray-500">
          {t('search.noResults')} "<strong>{query}</strong>"{t('search.noResultsEnd')}
        </p>
      )}

      {data && displayedResults.length > 0 && (
        <div className="space-y-8">
          {shownCategories.map(type => {
            const items = groupedByType(type)
            if (items.length === 0) return null
            const meta = CATEGORY_META[type]
            return (
              <section key={type} className="space-y-2">
                <h2 className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider ${meta.color}`}>
                  {meta.icon}
                  {meta.label} ({items.length})
                </h2>
                <div className="space-y-1.5">
                  {items.map(result => (
                    <button
                      key={result.id}
                      onClick={() => handleClick(result)}
                      className="w-full text-left rounded-lg border border-gray-200 bg-white px-4 py-3 hover:bg-gray-50 hover:border-gray-300 transition-colors space-y-0.5"
                    >
                      <div className="text-sm font-medium text-gray-900 truncate">
                        {highlight(result.title, query)}
                      </div>
                      <div className="text-xs text-gray-500 line-clamp-2">
                        {highlight(result.subtitle, query)}
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
