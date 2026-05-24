import { get, post } from './client'
import type { InteractionEvent } from '../types'

export const interactionsApi = {
  list: (mediaId: string) =>
    get<InteractionEvent[]>(`/interactions/media/${mediaId}`),
  extract: (mediaId: string) =>
    post<{ extracting: boolean; task_id: string }>(`/interactions/media/${mediaId}/extract`),
}
