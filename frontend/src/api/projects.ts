import { get, post, patch, del } from './client'
import type { Project } from '../types'

export const projectsApi = {
  list: () => get<Project[]>('/projects'),
  get: (id: string) => get<Project>(`/projects/${id}`),
  create: (data: { name: string; description?: string }) =>
    post<Project>('/projects', data),
  update: (id: string, data: { name?: string; description?: string }) =>
    patch<Project>(`/projects/${id}`, data),
  remove: (id: string) => del(`/projects/${id}`),
}
