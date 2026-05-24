import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { CheckCircle, XCircle, Loader, AlertTriangle, Save, Pencil, Trash2, Plus } from 'lucide-react'
import { settingsApi } from '../api/settings'
import { projectsApi } from '../api/projects'
import type { Project, SettingsUpdate } from '../types'

function Field({
  label,
  children,
  hint,
}: {
  label: string
  children: React.ReactNode
  hint?: string
}) {
  return (
    <div className="grid grid-cols-3 items-center gap-4 py-2.5 border-b border-gray-100 last:border-0">
      <label className="text-sm text-gray-600 col-span-1">{label}</label>
      <div className="col-span-2">
        {children}
        {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
      </div>
    </div>
  )
}

const inputCls =
  'w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500'
const selectCls = inputCls

function TestButton({
  label,
  mutFn,
}: {
  label: string
  mutFn: () => Promise<{ ok: boolean; error?: string }>
}) {
  const mut = useMutation({ mutationFn: mutFn })
  return (
    <div className="flex items-center gap-3">
      <button
        onClick={() => mut.mutate()}
        disabled={mut.isPending}
        className="flex items-center gap-2 rounded-md border border-gray-300 px-4 py-1.5 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
      >
        {mut.isPending && <Loader className="h-4 w-4 animate-spin" />}
        Test {label}
      </button>
      {mut.data && (
        <span className={`flex items-center gap-1 text-sm ${mut.data.ok ? 'text-green-600' : 'text-red-600'}`}>
          {mut.data.ok ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
          {mut.data.ok ? 'Connected' : (mut.data.error ?? 'Failed')}
        </span>
      )}
      {mut.isError && (
        <span className="flex items-center gap-1 text-sm text-red-600">
          <XCircle className="h-4 w-4" />
          {(mut.error as Error).message}
        </span>
      )}
    </div>
  )
}

export function SettingsPage() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ['settings'], queryFn: settingsApi.get })

  const [form, setForm] = useState<SettingsUpdate>({})
  const [restartWarning, setRestartWarning] = useState<string[]>([])
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (data) {
      setForm({
        llm_provider: data.llm_provider,
        deepseek_model: data.llm_model,
        deepseek_base_url: data.llm_base_url,
        asr_provider: data.asr_provider,
        asr_model: data.asr_model,
        asr_device: data.asr_device,
        asr_compute_type: data.asr_compute_type,
        default_language: data.default_language,
        cost_mode: data.cost_mode,
      })
    }
  }, [data])

  const saveMut = useMutation({
    mutationFn: () => settingsApi.patch(form),
    onSuccess: result => {
      qc.invalidateQueries({ queryKey: ['settings'] })
      setRestartWarning(result.requires_restart)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    },
  })

  const set = (key: keyof SettingsUpdate) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => setForm(f => ({ ...f, [key]: e.target.value }))

  if (isLoading || !data) return <div className="p-6 text-sm text-gray-500">Loading…</div>

  return (
    <div className="p-6 space-y-8 max-w-2xl">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Settings</h1>
        <div className="flex items-center gap-3">
          {saved && (
            <span className="flex items-center gap-1 text-sm text-green-600">
              <CheckCircle className="h-4 w-4" /> Saved
            </span>
          )}
          {saveMut.isError && (
            <span className="text-sm text-red-600">{(saveMut.error as Error).message}</span>
          )}
          <button
            onClick={() => saveMut.mutate()}
            disabled={saveMut.isPending}
            className="flex items-center gap-2 rounded-md bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-50"
          >
            {saveMut.isPending ? <Loader className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save
          </button>
        </div>
      </div>

      {restartWarning.length > 0 && (
        <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800">
          <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
          <span>
            Restart the backend for changes to take effect:{' '}
            <strong>{restartWarning.join(', ')}</strong>
          </span>
        </div>
      )}

      {/* LLM */}
      <section className="space-y-1">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500 pb-1">
          LLM Provider
        </h2>
        <div className="rounded-lg border border-gray-200 bg-white px-4">
          <Field label="Provider">
            <select value={form.llm_provider ?? ''} onChange={set('llm_provider')} className={selectCls}>
              <option value="deepseek">DeepSeek</option>
              <option value="stub">Stub (testing)</option>
            </select>
          </Field>
          <Field label="API Key" hint="Write-only. Leave blank to keep current value.">
            <input
              type="password"
              value={form.deepseek_api_key ?? ''}
              onChange={set('deepseek_api_key')}
              placeholder={data.llm_key_configured ? '••••••••••••' : 'Not configured'}
              className={inputCls}
              autoComplete="off"
            />
          </Field>
          <Field label="Model">
            <input value={form.deepseek_model ?? ''} onChange={set('deepseek_model')} className={inputCls} />
          </Field>
          <Field label="Base URL">
            <input value={form.deepseek_base_url ?? ''} onChange={set('deepseek_base_url')} className={inputCls} />
          </Field>
          <Field label="Cost Mode">
            <select value={form.cost_mode ?? ''} onChange={set('cost_mode')} className={selectCls}>
              <option value="economy">Economy — shorter summaries, fewer tokens</option>
              <option value="standard">Standard</option>
              <option value="high_quality">High Quality — detailed, slower, more expensive</option>
            </select>
          </Field>
        </div>
        <TestButton label="LLM" mutFn={settingsApi.testLlm} />
      </section>

      {/* ASR */}
      <section className="space-y-1">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500 pb-1">
          Speech Recognition (ASR)
        </h2>
        <div className="rounded-lg border border-gray-200 bg-white px-4">
          <Field label="Provider">
            <select value={form.asr_provider ?? ''} onChange={set('asr_provider')} className={selectCls}>
              <option value="local_faster_whisper">Local (faster-whisper)</option>
              <option value="stub">Stub (testing)</option>
            </select>
          </Field>
          <Field label="Model" hint="Restart required after changing.">
            <select value={form.asr_model ?? ''} onChange={set('asr_model')} className={selectCls}>
              {['tiny', 'base', 'small', 'medium', 'large-v2', 'large-v3'].map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </Field>
          <Field label="Device" hint="Restart required after changing.">
            <select value={form.asr_device ?? ''} onChange={set('asr_device')} className={selectCls}>
              <option value="cpu">CPU</option>
              <option value="cuda">CUDA (NVIDIA GPU)</option>
              <option value="mps">MPS (Apple Silicon)</option>
            </select>
          </Field>
          <Field label="Compute Type" hint="Restart required after changing.">
            <select value={form.asr_compute_type ?? ''} onChange={set('asr_compute_type')} className={selectCls}>
              <option value="int8">int8 (fastest, CPU)</option>
              <option value="float16">float16 (GPU recommended)</option>
              <option value="float32">float32 (highest precision)</option>
            </select>
          </Field>
          <Field label="Default Language">
            <input
              value={form.default_language ?? ''}
              onChange={set('default_language')}
              placeholder="auto"
              className={inputCls}
            />
          </Field>
        </div>
        <TestButton label="ASR" mutFn={settingsApi.testAsr} />
      </section>

      {/* System (read-only) */}
      <section className="space-y-1">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500 pb-1">System</h2>
        <div className="rounded-lg border border-gray-200 bg-white px-4 divide-y divide-gray-100">
          {[
            ['Environment', data.app_env],
            ['Data Directory', data.app_data_dir],
            ['Diarization', data.diarization_provider],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between py-2.5">
              <span className="text-sm text-gray-600">{label}</span>
              <span className="text-sm font-mono text-gray-900">{value}</span>
            </div>
          ))}
        </div>
        <p className="text-xs text-gray-400 pt-1">
          Settings are persisted to{' '}
          <code className="font-mono bg-gray-100 px-1 rounded">.env</code>.
          Changes to ASR model/device require a backend restart.
        </p>
      </section>

      {/* Projects */}
      <ProjectsSection />
    </div>
  )
}

function ProjectsSection() {
  const qc = useQueryClient()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [newName, setNewName] = useState('')
  const [showNew, setShowNew] = useState(false)

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: projectsApi.list,
  })

  const renameMut = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      projectsApi.update(id, { name }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['projects'] })
      setEditingId(null)
    },
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => projectsApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['projects'] })
      qc.invalidateQueries({ queryKey: ['media'] })
      setConfirmDeleteId(null)
    },
  })

  const createMut = useMutation({
    mutationFn: (name: string) => projectsApi.create({ name }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['projects'] })
      setNewName('')
      setShowNew(false)
    },
  })

  return (
    <section className="space-y-1">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500 pb-1">Projects</h2>
      <div className="rounded-lg border border-gray-200 bg-white divide-y divide-gray-100">
        {projects.map((p: Project) => (
          <div key={p.project_id} className="flex items-center gap-3 px-4 py-3">
            {editingId === p.project_id ? (
              <input
                value={editName}
                onChange={e => setEditName(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && editName.trim()) renameMut.mutate({ id: p.project_id, name: editName.trim() })
                  if (e.key === 'Escape') setEditingId(null)
                }}
                autoFocus
                className="flex-1 rounded border border-gray-300 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            ) : (
              <span className="flex-1 text-sm text-gray-900">{p.name}</span>
            )}
            <div className="flex items-center gap-1">
              {editingId === p.project_id ? (
                <>
                  <button
                    onClick={() => editName.trim() && renameMut.mutate({ id: p.project_id, name: editName.trim() })}
                    disabled={renameMut.isPending || !editName.trim()}
                    className="px-2 py-1 text-xs rounded bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-50"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="px-2 py-1 text-xs rounded border border-gray-300 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                </>
              ) : confirmDeleteId === p.project_id ? (
                <>
                  <span className="text-xs text-red-600 mr-1">Delete all data?</span>
                  <button
                    onClick={() => deleteMut.mutate(p.project_id)}
                    disabled={deleteMut.isPending}
                    className="px-2 py-1 text-xs rounded bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    Confirm
                  </button>
                  <button
                    onClick={() => setConfirmDeleteId(null)}
                    className="px-2 py-1 text-xs rounded border border-gray-300 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => { setEditingId(p.project_id); setEditName(p.name) }}
                    className="p-1 text-gray-400 hover:text-gray-700"
                    title="Rename"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setConfirmDeleteId(p.project_id)}
                    className="p-1 text-gray-400 hover:text-red-600"
                    title="Delete project"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
        {showNew && (
          <div className="flex items-center gap-2 px-4 py-3">
            <input
              value={newName}
              onChange={e => setNewName(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && newName.trim()) createMut.mutate(newName.trim())
                if (e.key === 'Escape') { setShowNew(false); setNewName('') }
              }}
              placeholder="Project name…"
              autoFocus
              className="flex-1 rounded border border-gray-300 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
            <button
              onClick={() => newName.trim() && createMut.mutate(newName.trim())}
              disabled={createMut.isPending || !newName.trim()}
              className="px-2 py-1 text-xs rounded bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-50"
            >
              Create
            </button>
            <button
              onClick={() => { setShowNew(false); setNewName('') }}
              className="px-2 py-1 text-xs rounded border border-gray-300 hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
      {!showNew && (
        <button
          onClick={() => setShowNew(true)}
          className="flex items-center gap-1.5 text-xs text-violet-600 hover:text-violet-700 pt-1"
        >
          <Plus className="h-3.5 w-3.5" />
          New Project
        </button>
      )}
    </section>
  )
}
