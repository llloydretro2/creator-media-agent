import { get, post } from './client'
import type { AppSettings } from '../types'

export const settingsApi = {
  get: () => get<AppSettings>('/settings'),
  testLlm: () => post<{ ok: boolean; provider: string; error?: string }>('/settings/test-llm-provider'),
  testAsr: () => post<{ ok: boolean; provider: string; model: string; error?: string }>('/settings/test-asr-provider'),
}
