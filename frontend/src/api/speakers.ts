import { get, post, patch } from './client'
import type { Speaker, SpeakerAppearance, SpeakerRole, SplitResult } from '../types'

export const speakersApi = {
  list: (projectId?: string) => {
    const qs = projectId ? `?project_id=${encodeURIComponent(projectId)}` : ''
    return get<Speaker[]>(`/speakers${qs}`)
  },
  get: (id: string) => get<Speaker>(`/speakers/${id}`),
  rename: (id: string, displayName: string) =>
    post<Speaker>(`/speakers/${id}/rename`, { display_name: displayName }),
  setRole: (id: string, role: SpeakerRole) =>
    post<Speaker>(`/speakers/${id}/set-role`, { role }),
  markHost: (id: string) => post<Speaker>(`/speakers/${id}/mark-host`),
  updateNotes: (id: string, notes: string) =>
    patch<Speaker>(`/speakers/${id}`, { notes }),
  appearances: (id: string) =>
    get<SpeakerAppearance[]>(`/speakers/${id}/appearances`),
  merge: (sourceId: string, targetId: string) =>
    post<{ merged: boolean; target_speaker: Speaker }>('/speakers/merge', {
      source_speaker_id: sourceId,
      target_speaker_id: targetId,
    }),
  split: (speakerId: string, appearanceIds: string[]) =>
    post<SplitResult>(`/speakers/${speakerId}/split`, { appearance_ids: appearanceIds }),
  generateProfile: (id: string) =>
    post<Speaker>(`/speakers/${id}/generate-profile`),
}
