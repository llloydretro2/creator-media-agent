import type { MediaStatus } from '../types'

const STATUS_LABELS: Record<MediaStatus, string> = {
  scanned: 'Scanned',
  audio_extracted: 'Audio Extracted',
  transcribed: 'Transcribed',
  diarized: 'Diarized',
  speaker_matched: 'Speakers Matched',
  summarized: 'Summarized',
  interactions_extracted: 'Interactions Extracted',
  completed: 'Completed',
  failed: 'Failed',
}

const STATUS_COLORS: Record<MediaStatus, string> = {
  scanned: 'bg-gray-100 text-gray-700',
  audio_extracted: 'bg-blue-50 text-blue-700',
  transcribed: 'bg-indigo-50 text-indigo-700',
  diarized: 'bg-violet-50 text-violet-700',
  speaker_matched: 'bg-purple-50 text-purple-700',
  summarized: 'bg-amber-50 text-amber-700',
  interactions_extracted: 'bg-teal-50 text-teal-700',
  completed: 'bg-green-50 text-green-700',
  failed: 'bg-red-50 text-red-700',
}

export function StatusBadge({ status }: { status: MediaStatus }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  )
}
