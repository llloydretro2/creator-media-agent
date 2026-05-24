import { get, post } from './client'
import type { ProcessingTask } from '../types'

export const tasksApi = {
  list: () => get<ProcessingTask[]>('/tasks'),
  get: (id: string) => get<ProcessingTask>(`/tasks/${id}`),
  cancel: (id: string) => post<ProcessingTask>(`/tasks/${id}/cancel`),
  retry: (id: string) => post<ProcessingTask>(`/tasks/${id}/retry`),
}
