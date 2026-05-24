import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Search, FileText, Film, Users, Zap } from 'lucide-react'
import { searchApi } from '../api/search'
import type { SearchResult, SearchResultType } from '../types'

const CATEGORY_META: Record<SearchResultType, { label: string; icon: React.ReactNode; color: string }> = {
  transcript: { label: 'Transcript', icon: <FileText className="h-3.5 w-3.5" />, color: 'text-indigo-600' },
  media: { label: 'Media', icon: <Film className="h-3.5 w-3.5" />, color: 'text-violet-600' },
  speaker: { label: 'Speaker', icon: <Users className="h-3.5 w-3.5" />, color: 'text-blue-600' },
  interaction: { label: 'Interaction', icon: <Zap className="h-3.5 w-3.5" />, color: 'text-amber-600' },
}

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
  const navigate = useNavigate()
  const [input, setInput] = useState('')
  const [query, setQuery] = useState('')
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (input.trim().length < 2) {
      setQuery('')
      return
    }
    debounceRef.current = setTimeout(() => setQuery(input.trim()), 300)
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [input])

  const { data, isFetching } = useQuery({
    queryKey: ['search', query],
    queryFn: () => searchApi.search(query),
    enabled: query.length >= 2,
    staleTime: 30_000,
  })

  const byType = (type: SearchResultType) =>
    (data?.results ?? []).filter(r => r.type === type)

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

  const categories: SearchResultType[] = ['transcript', 'media', 'speaker', 'interaction']

  return (
    <div className="p-6 space-y-6 max-w-3xl">
      <h1 className="text-xl font-semibold">Search</h1>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <input
          autoFocus
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="搜索转录文本、文件名、说话人、互动话题…"
          className="w-full rounded-lg border border-gray-300 pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
        />
        {isFetching && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin rounded-full border-2 border-violet-400 border-t-transparent" />
        )}
      </div>

      {!query && (
        <p className="text-sm text-gray-400">输入至少 2 个字符开始搜索</p>
      )}

      {query && data && data.total === 0 && !isFetching && (
        <p className="text-sm text-gray-500">没有找到与 "<strong>{query}</strong>" 相关的内容</p>
      )}

      {data && data.total > 0 && (
        <div className="space-y-8">
          {categories.map(type => {
            const items = byType(type)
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
