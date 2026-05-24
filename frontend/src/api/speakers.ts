import { get, post, patch } from './client'
import type { Speaker, SpeakerAppearance, SpeakerRole } from '../types'

export const speakersApi = {
  list: () => get<Speaker[]>('/speakers'),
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
    post<{ merged: boolean }>(`/speakers/${sourceId}/merge`, { target_id: targetId }),
  generateProfile: (id: string) =>
    post<Speaker>(`/speakers/${id}/generate-profile`),
}
