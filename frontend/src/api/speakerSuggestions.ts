import { get, post } from './client'
import type { SpeakerMatchSuggestion } from '../types'

export const suggestionsApi = {
  list: (projectId?: string) => {
    const params = new URLSearchParams()
    if (projectId) params.set('project_id', projectId)
    const qs = params.toString()
    return get<SpeakerMatchSuggestion[]>(`/speaker-suggestions${qs ? `?${qs}` : ''}`)
  },
  generate: (projectId: string) =>
    post<{ task_id: string }>('/speaker-suggestions/generate', { project_id: projectId }),
  accept: (id: string) =>
    post<{ merged: boolean; target_speaker_id?: string }>(`/speaker-suggestions/${id}/accept`),
  reject: (id: string) =>
    post<{ rejected: boolean }>(`/speaker-suggestions/${id}/reject`),
}
