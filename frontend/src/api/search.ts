import { get } from './client'
import type { SearchResponse } from '../types'

export const searchApi = {
  search: (q: string, limit = 50) =>
    get<SearchResponse>(`/search?q=${encodeURIComponent(q)}&limit=${limit}`),
}

export const exportUrl = {
  transcript: (mediaId: string, format: 'txt' | 'srt' | 'json') =>
    `/api/media/${mediaId}/export/transcript?format=${format}`,
  summary: (mediaId: string) =>
    `/api/media/${mediaId}/export/summary`,
  projectZip: (projectId: string) =>
    `/api/projects/${projectId}/export`,
}
