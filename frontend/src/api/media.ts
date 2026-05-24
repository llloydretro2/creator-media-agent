import { get, post } from './client'
import type { MediaFile, Utterance, MediaSummary } from '../types'

export const mediaApi = {
  list: (projectId?: string) =>
    get<MediaFile[]>(projectId ? `/media?project_id=${projectId}` : '/media'),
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
  transcript: (mediaId: string) => get<Utterance[]>(`/media/${mediaId}/transcript`),
  summary: (mediaId: string) => get<MediaSummary>(`/media/${mediaId}/summary`),
}
