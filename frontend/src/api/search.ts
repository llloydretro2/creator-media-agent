import { get, post } from './client'
import type { SearchResponse } from '../types'

export const searchApi = {
  search: (q: string, limit = 50, type?: string, speakerId?: string) => {
    const params = new URLSearchParams({ q, limit: String(limit) })
    if (type) params.set('type', type)
    if (speakerId) params.set('speaker_id', speakerId)
    return get<SearchResponse>(`/search?${params}`)
  },
  reindex: (projectId?: string) => {
    const params = projectId ? `?project_id=${encodeURIComponent(projectId)}` : ''
    return post<{ reindexing: boolean; task_id: string }>(`/search/reindex${params}`)
  },
}

export const exportUrl = {
  transcript: (mediaId: string, format: 'txt' | 'srt' | 'json') =>
    `/api/media/${mediaId}/export/transcript?format=${format}`,
  summary: (mediaId: string) =>
    `/api/media/${mediaId}/export/summary`,
  projectZip: (projectId: string) =>
    `/api/projects/${projectId}/export`,
}
