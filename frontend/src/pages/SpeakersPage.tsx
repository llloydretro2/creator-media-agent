import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Pencil, Star, Users, GitMerge } from 'lucide-react'
import { speakersApi } from '../api/speakers'
import type { Speaker, SpeakerRole } from '../types'

const ROLE_LABELS: Record<SpeakerRole, string> = {
  host: 'Host',
  guest: 'Guest',
  unknown: 'Unknown',
}

function EditNameModal({ speaker, onClose }: { speaker: Speaker; onClose: () => void }) {
  const qc = useQueryClient()
  const [name, setName] = useState(speaker.display_name)

  const mut = useMutation({
    mutationFn: () => speakersApi.rename(speaker.speaker_id, name),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['speakers'] })
      onClose()
    },
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div className="bg-white rounded-lg shadow-lg p-6 w-80 space-y-4">
        <h3 className="font-semibold">Rename Speaker</h3>
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
          onKeyDown={e => e.key === 'Enter' && mut.mutate()}
          autoFocus
        />
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-sm rounded-md border border-gray-300 hover:bg-gray-50">
            Cancel
          </button>
          <button
            onClick={() => mut.mutate()}
            disabled={mut.isPending || !name.trim()}
            className="px-4 py-2 text-sm rounded-md bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-50"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  )
}

function MergeModal({
  source,
  speakers,
  onClose,
}: {
  source: Speaker
  speakers: Speaker[]
  onClose: () => void
}) {
  const qc = useQueryClient()
  const [targetId, setTargetId] = useState('')
  const others = speakers.filter(s => s.speaker_id !== source.speaker_id)
  const targetName = others.find(s => s.speaker_id === targetId)?.display_name

  const mut = useMutation({
    mutationFn: () => speakersApi.merge(source.speaker_id, targetId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['speakers'] })
      onClose()
    },
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div className="bg-white rounded-lg shadow-lg p-6 w-96 space-y-4">
        <h3 className="font-semibold">Merge Speaker</h3>
        <p className="text-sm text-gray-600">
          Merge <span className="font-medium">{source.display_name}</span> into another speaker.
          All utterances and appearances will be reassigned. This cannot be undone.
        </p>
        <select
          value={targetId}
          onChange={e => setTargetId(e.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
        >
          <option value="">Select target speaker…</option>
          {others.map(s => (
            <option key={s.speaker_id} value={s.speaker_id}>{s.display_name}</option>
          ))}
        </select>
        {targetId && (
          <p className="text-xs text-red-600 bg-red-50 rounded p-2">
            "{source.display_name}" will be deleted and all its data merged into "{targetName}".
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-sm rounded-md border border-gray-300 hover:bg-gray-50">
            Cancel
          </button>
          <button
            onClick={() => mut.mutate()}
            disabled={mut.isPending || !targetId}
            className="px-4 py-2 text-sm rounded-md bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
          >
            {mut.isPending ? 'Merging…' : 'Merge'}
          </button>
        </div>
      </div>
    </div>
  )
}

export function SpeakersPage() {
  const qc = useQueryClient()
  const [editing, setEditing] = useState<Speaker | null>(null)
  const [merging, setMerging] = useState<Speaker | null>(null)

  const { data: speakers = [], isLoading } = useQuery({
    queryKey: ['speakers'],
    queryFn: speakersApi.list,
  })

  const roleMut = useMutation({
    mutationFn: ({ id, role }: { id: string; role: SpeakerRole }) =>
      speakersApi.setRole(id, role),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['speakers'] }),
  })

  const hostMut = useMutation({
    mutationFn: (id: string) => speakersApi.markHost(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['speakers'] }),
  })

  if (isLoading) return <div className="p-6 text-sm text-gray-500">Loading…</div>

  return (
    <div className="p-6 space-y-6">
      {editing && <EditNameModal speaker={editing} onClose={() => setEditing(null)} />}
      {merging && (
        <MergeModal
          source={merging}
          speakers={speakers}
          onClose={() => setMerging(null)}
        />
      )}

      <h1 className="text-xl font-semibold">Speaker Archive</h1>

      {speakers.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 p-12 text-center">
          <Users className="mx-auto h-8 w-8 text-gray-400 mb-2" />
          <p className="text-sm text-gray-500">No speakers yet. Process media files to discover speakers.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr className="bg-gray-50">
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Host</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {speakers.map((s: Speaker) => (
                <tr key={s.speaker_id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/speakers/${s.speaker_id}`}
                        className="text-sm font-medium text-violet-700 hover:underline"
                      >
                        {s.display_name}
                      </Link>
                      {s.user_named && (
                        <span className="text-xs text-violet-500" title="User-named">✦</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={s.role}
                      onChange={e => roleMut.mutate({ id: s.speaker_id, role: e.target.value as SpeakerRole })}
                      className="rounded border border-gray-300 px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-violet-500"
                    >
                      {(['host', 'guest', 'unknown'] as SpeakerRole[]).map(r => (
                        <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => hostMut.mutate(s.speaker_id)}
                      title="Mark as primary host"
                      className={s.is_host ? 'text-amber-500' : 'text-gray-300 hover:text-amber-400'}
                    >
                      <Star className="h-4 w-4" fill={s.is_host ? 'currentColor' : 'none'} />
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => setMerging(s)}
                        className="text-gray-400 hover:text-gray-700"
                        title="Merge into another speaker"
                        disabled={speakers.length < 2}
                      >
                        <GitMerge className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setEditing(s)}
                        className="text-gray-400 hover:text-gray-700"
                        title="Rename"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
