import { useQuery, useMutation } from '@tanstack/react-query'
import { CheckCircle, XCircle, Loader } from 'lucide-react'
import { settingsApi } from '../api/settings'

function Row({ label, value }: { label: string; value: string | boolean }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
      <span className="text-sm text-gray-600">{label}</span>
      <span className="text-sm font-medium text-gray-900 font-mono">
        {typeof value === 'boolean' ? (value ? 'yes' : 'no') : value}
      </span>
    </div>
  )
}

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
        className="flex items-center gap-2 rounded-md border border-gray-300 px-4 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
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
  const { data, isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: settingsApi.get,
  })

  if (isLoading) return <div className="p-6 text-sm text-gray-500">Loading…</div>
  if (!data) return null

  return (
    <div className="p-6 space-y-8 max-w-2xl">
      <h1 className="text-xl font-semibold">Settings</h1>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-500">LLM Provider</h2>
        <div className="rounded-lg border border-gray-200 bg-white p-4 space-y-0">
          <Row label="Provider" value={data.llm_provider} />
          <Row label="Model" value={data.llm_model} />
          <Row label="API Key Configured" value={data.llm_key_configured} />
          <Row label="Cost Mode" value={data.cost_mode} />
        </div>
        <TestButton label="LLM" mutFn={settingsApi.testLlm} />
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-500">Speech Recognition (ASR)</h2>
        <div className="rounded-lg border border-gray-200 bg-white p-4 space-y-0">
          <Row label="Provider" value={data.asr_provider} />
          <Row label="Model" value={data.asr_model} />
          <Row label="Device" value={data.asr_device} />
          <Row label="Language" value={data.default_language} />
        </div>
        <TestButton label="ASR" mutFn={settingsApi.testAsr} />
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-500">System</h2>
        <div className="rounded-lg border border-gray-200 bg-white p-4 space-y-0">
          <Row label="Environment" value={data.app_env} />
          <Row label="Data Directory" value={data.app_data_dir} />
          <Row label="Diarization" value={data.diarization_provider} />
        </div>
        <p className="text-xs text-gray-500">
          Configuration is loaded from the <code className="font-mono bg-gray-100 px-1 rounded">.env</code> file.
          Restart the backend server after making changes.
        </p>
      </section>
    </div>
  )
}
