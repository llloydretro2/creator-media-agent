export type MediaStatus =
  | 'scanned'
  | 'audio_extracted'
  | 'transcribed'
  | 'diarized'
  | 'speaker_matched'
  | 'summarized'
  | 'interactions_extracted'
  | 'completed'
  | 'failed'

export type SpeakerRole = 'host' | 'guest' | 'unknown'

export type TaskStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled'

export interface Project {
  project_id: string
  name: string
  description: string | null
  created_at: string
  updated_at: string
}

export interface MediaFile {
  media_id: string
  project_id: string | null
  file_path: string
  file_name: string
  file_size: number | null
  duration_seconds: number | null
  file_hash: string | null
  status: MediaStatus
  error_message: string | null
  user_notes: string | null
  is_favorite: number
  created_at: string
  updated_at: string
}

export interface SplitResult {
  split: boolean
  new_speaker: Speaker
  original_speaker: Speaker
}

export interface SpeakerMatchSuggestion {
  suggestion_id: string
  speaker_a: Speaker
  speaker_b: Speaker
  confidence: number
  reason: string | null
  status: string
  created_at: string | null
}

export interface SpeakerProfile {
  bio: string
  communication_style: string
  common_topics: string[]
  notable_traits: string
}

export interface Speaker {
  speaker_id: string
  display_name: string
  role: SpeakerRole
  is_host: boolean
  user_named: boolean
  notes: string | null
  ai_profile: string | null
  appearance_count: number
  total_speaking_time: number
  created_at: string
  updated_at: string
}

export interface SpeakerAppearance {
  appearance_id: string
  speaker_id: string | null
  media_id: string | null
  local_speaker_label: string | null
  speaking_time: number | null
  match_confidence: number | null
  match_method: string | null
  confirmed_by_user: number
  created_at: string | null
}

export interface Utterance {
  utterance_id: string
  media_id: string | null
  speaker_id: string | null
  local_speaker_label: string | null
  start_time: number | null
  end_time: number | null
  language: string | null
  raw_text: string | null
  normalized_text: string | null
  asr_confidence: number | null
  created_at: string | null
}

export interface MediaSummary {
  summary_id: string
  media_id: string
  title: string | null
  archive_title: string | null
  short_summary: string | null
  detailed_summary: string | null
  tags: string | null
  topics: string | null
  clip_worthy_score: number | null
  clip_worthy_reason: string | null
  created_at: string
  updated_at: string
}

export interface ProcessingTask {
  task_id: string
  project_id: string | null
  task_type: string
  related_id: string | null
  status: TaskStatus
  progress: number | null
  error_message: string | null
  created_at: string
  updated_at: string
  started_at: string | null
  completed_at: string | null
}

export type SearchResultType = 'transcript' | 'media' | 'speaker' | 'interaction'

export interface SearchResult {
  type: SearchResultType
  id: string
  media_id: string | null
  title: string
  subtitle: string
  start_time: number | null
  utterance_id: string | null
}

export interface SearchResponse {
  query: string
  total: number
  results: SearchResult[]
}

export interface InteractionEvent {
  interaction_id: string
  media_id: string | null
  start_time: number | null
  end_time: number | null
  participants: string[]
  interaction_type: string | null
  topic: string | null
  tone: string | null
  summary: string | null
  evidence_utterance_ids: string[]
  evidence_text: string | null
  clip_worthy_score: number | null
  created_at: string | null
}

export interface InteractionUpdate {
  topic?: string
  summary?: string
  tone?: string
  clip_worthy_score?: number
}

export interface AppSettings {
  llm_provider: string
  llm_model: string
  llm_base_url: string
  asr_provider: string
  asr_model: string
  asr_device: string
  asr_compute_type: string
  default_language: string
  diarization_provider: string
  cost_mode: string
  app_data_dir: string
  app_env: string
  llm_key_configured: boolean
}

export interface SettingsUpdate {
  llm_provider?: string
  deepseek_api_key?: string
  deepseek_model?: string
  deepseek_base_url?: string
  asr_provider?: string
  asr_model?: string
  asr_device?: string
  asr_compute_type?: string
  default_language?: string
  cost_mode?: string
}

export interface SettingsSaveResult extends AppSettings {
  requires_restart: string[]
}
