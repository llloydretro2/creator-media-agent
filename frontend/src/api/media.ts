import { get, post, patch, del } from './client'
import type { MediaFile, Utterance, MediaSummary } from '../types'

export type MediaSort = 'created_at_desc' | 'created_at_asc' | 'duration_desc' | 'clip_score_desc'

export const mediaApi = {
  list: (projectId?: string, sort: MediaSort = 'created_at_desc', clipScoreMin?: number, favoritesOnly?: boolean) => {
    const params = new URLSearchParams()
    if (projectId) params.set('project_id', projectId)
    params.set('sort', sort)
    if (clipScoreMin !== undefined) params.set('clip_score_min', String(clipScoreMin))
    if (favoritesOnly) params.set('favorites_only', 'true')
    return get<MediaFile[]>(`/media?${params}`)
  },
  get: (id: string) => get<MediaFile>(`/media/${id}`),
  scan: (projectId: string, directory: string) =>
    post<{ result: string; counts: Record<string, number> }>('/media/scan', {
      project_id: projectId,
      directory,
    }),
  process: (projectId: string, mediaIds?: string[]) =>
    post<{ queued: number; task_ids: string[] }>('/media/process', {
      project_id: projectId,
      media_ids: mediaIds ?? null,
    }),
  reprocess: (mediaId: string) =>
    post<{ reprocessing: boolean; task_id: string }>(`/media/${mediaId}/reprocess`),
  resummarize: (mediaId: string) =>
    post<{ resummarizing: boolean; task_id: string }>(`/media/${mediaId}/re-summarize`),
  updateNotes: (mediaId: string, notes: string) =>
    patch<MediaFile>(`/media/${mediaId}`, { user_notes: notes }),
  toggleFavorite: (mediaId: string, value: boolean) =>
    patch<MediaFile>(`/media/${mediaId}`, { is_favorite: value }),
  remove: (mediaId: string) => del(`/media/${mediaId}`),
  transcript: (mediaId: string) => get<Utterance[]>(`/media/${mediaId}/transcript`),
  summary: (mediaId: string) => get<MediaSummary>(`/media/${mediaId}/summary`),
}
