import { get, post, patch } from './client'
import type { AppSettings, SettingsUpdate, SettingsSaveResult } from '../types'

export const settingsApi = {
  get: () => get<AppSettings>('/settings'),
  patch: (data: SettingsUpdate) => patch<SettingsSaveResult>('/settings', data),
  testLlm: () => post<{ ok: boolean; provider: string; error?: string }>('/settings/test-llm-provider'),
  testAsr: () => post<{ ok: boolean; provider: string; model: string; error?: string }>('/settings/test-asr-provider'),
}
