import { get, post, patch, del } from './client'
import type { InteractionEvent, InteractionUpdate } from '../types'

export const interactionsApi = {
  list: (mediaId: string) =>
    get<InteractionEvent[]>(`/interactions/media/${mediaId}`),
  listByParticipant: (name: string) =>
    get<InteractionEvent[]>(`/interactions?participant=${encodeURIComponent(name)}&limit=50`),
  extract: (mediaId: string) =>
    post<{ extracting: boolean; task_id: string }>(`/interactions/media/${mediaId}/extract`),
  update: (interactionId: string, data: InteractionUpdate) =>
    patch<InteractionEvent>(`/interactions/${interactionId}`, data),
  remove: (interactionId: string) => del(`/interactions/${interactionId}`),
}
