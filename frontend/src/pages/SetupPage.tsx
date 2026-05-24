import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Archive, CheckCircle, XCircle, Loader, ArrowRight } from 'lucide-react'
import { projectsApi } from '../api/projects'
import { settingsApi } from '../api/settings'
import { mediaApi } from '../api/media'

type Step = 1 | 2 | 3

const inputCls =
  'w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500'

function StepIndicator({ current }: { current: Step }) {
  return (
    <div className="flex items-center gap-2 mb-8">
      {([1, 2, 3] as Step[]).map(n => (
        <div key={n} className="flex items-center gap-2">
          <div
            className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-semibold ${
              n < current
                ? 'bg-violet-600 text-white'
                : n === current
                ? 'bg-violet-100 text-violet-700 ring-2 ring-violet-600'
                : 'bg-gray-100 text-gray-400'
            }`}
          >
            {n < current ? <CheckCircle className="h-4 w-4" /> : n}
          </div>
          {n < 3 && <div className={`h-px w-8 ${n < current ? 'bg-violet-600' : 'bg-gray-200'}`} />}
        </div>
      ))}
    </div>
  )
}

export function SetupPage() {
  const navigate = useNavigate()
  const qc = useQueryClient()

  const [step, setStep] = useState<Step>(1)
  const [projectId, setProjectId] = useState('')
  const [projectName, setProjectName] = useState('')

  // Step 2
  const [provider, setProvider] = useState('deepseek')
  const [apiKey, setApiKey] = useState('')
  const [testResult, setTestResult] = useState<{ ok: boolean; error?: string } | null>(null)
  const [testing, setTesting] = useState(false)

  // Step 3
  const [scanDir, setScanDir] = useState('')
  const [scanResult, setScanResult] = useState<{ new: number; skipped: number } | null>(null)
  const [scanning, setScanning] = useState(false)

  // Step 1: create project
  const createMut = useMutation({
    mutationFn: () => projectsApi.create({ name: projectName.trim() }),
    onSuccess: proj => {
      setProjectId(proj.project_id)
      qc.invalidateQueries({ queryKey: ['projects'] })
      setStep(2)
    },
  })

  // Step 2: save LLM settings
  async function handleSaveLlm() {
    const patch: Record<string, string> = { llm_provider: provider }
    if (provider === 'deepseek' && apiKey) patch.deepseek_api_key = apiKey
    await settingsApi.patch(patch)
    qc.invalidateQueries({ queryKey: ['settings'] })
    setStep(3)
  }

  async function handleTestLlm() {
    setTesting(true)
    setTestResult(null)
    try {
      if (provider === 'deepseek' && apiKey) {
        await settingsApi.patch({ llm_provider: provider, deepseek_api_key: apiKey })
      } else {
        await settingsApi.patch({ llm_provider: provider })
      }
      const result = await settingsApi.testLlm()
      setTestResult(result)
    } catch (e) {
      setTestResult({ ok: false, error: (e as Error).message })
    } finally {
      setTesting(false)
    }
  }

  // Step 3: scan directory
  async function handleScan() {
    setScanning(true)
    setScanResult(null)
    try {
      const res = await mediaApi.scan(projectId, scanDir)
      setScanResult({ new: res.counts.new ?? 0, skipped: res.counts.skipped ?? 0 })
      qc.invalidateQueries({ queryKey: ['media'] })
    } catch (e) {
      setScanResult({ new: 0, skipped: 0 })
    } finally {
      setScanning(false)
    }
  }

  function handleFinish() {
    navigate('/library')
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white rounded-xl shadow-sm border border-gray-200 p-8">
        <div className="flex items-center gap-2 mb-6">
          <Archive className="h-6 w-6 text-violet-600" />
          <h1 className="text-lg font-semibold">Welcome to Stream Archive</h1>
        </div>

        <StepIndicator current={step} />

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <h2 className="font-medium text-gray-900 mb-1">Create your first project</h2>
              <p className="text-sm text-gray-500">Projects group your media files together.</p>
            </div>
            <input
              value={projectName}
              onChange={e => setProjectName(e.target.value)}
              placeholder="e.g. My Stream Archive"
              className={inputCls}
              onKeyDown={e => e.key === 'Enter' && projectName.trim() && createMut.mutate()}
              autoFocus
            />
            {createMut.isError && (
              <p className="text-sm text-red-600">{(createMut.error as Error).message}</p>
            )}
            <button
              onClick={() => createMut.mutate()}
              disabled={!projectName.trim() || createMut.isPending}
              className="w-full flex items-center justify-center gap-2 rounded-md bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-50"
            >
              {createMut.isPending ? <Loader className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
              Create Project
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <h2 className="font-medium text-gray-900 mb-1">Configure LLM provider</h2>
              <p className="text-sm text-gray-500">The LLM generates summaries and extracts interactions.</p>
            </div>
            <div className="space-y-3">
              <select
                value={provider}
                onChange={e => { setProvider(e.target.value); setTestResult(null) }}
                className={inputCls}
              >
                <option value="deepseek">DeepSeek (recommended)</option>
                <option value="stub">Stub — no API key, fake output for testing</option>
              </select>
              {provider === 'deepseek' && (
                <input
                  type="password"
                  value={apiKey}
                  onChange={e => { setApiKey(e.target.value); setTestResult(null) }}
                  placeholder="DeepSeek API key"
                  className={inputCls}
                  autoComplete="off"
                />
              )}
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleTestLlm}
                disabled={testing || (provider === 'deepseek' && !apiKey)}
                className="flex items-center gap-2 rounded-md border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50 disabled:opacity-50"
              >
                {testing && <Loader className="h-4 w-4 animate-spin" />}
                Test Connection
              </button>
              {testResult && (
                <span className={`flex items-center gap-1 text-sm ${testResult.ok ? 'text-green-600' : 'text-red-600'}`}>
                  {testResult.ok ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                  {testResult.ok ? 'Connected' : (testResult.error ?? 'Failed')}
                </span>
              )}
            </div>
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setStep(1)}
                className="flex-1 rounded-md border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50"
              >
                Back
              </button>
              <button
                onClick={handleSaveLlm}
                disabled={provider === 'deepseek' && !apiKey && !testResult?.ok}
                className="flex-1 flex items-center justify-center gap-2 rounded-md bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-50"
              >
                <ArrowRight className="h-4 w-4" />
                Continue
              </button>
            </div>
            {provider === 'stub' && (
              <p className="text-xs text-gray-400">Stub mode generates fake output — useful for testing the UI without an API key.</p>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div>
              <h2 className="font-medium text-gray-900 mb-1">Scan your media directory</h2>
              <p className="text-sm text-gray-500">Enter the path to a folder containing video or audio files.</p>
            </div>
            <input
              value={scanDir}
              onChange={e => setScanDir(e.target.value)}
              placeholder="/Users/you/Videos"
              className={inputCls}
              autoFocus
            />
            <button
              onClick={handleScan}
              disabled={scanning || !scanDir.trim()}
              className="w-full flex items-center justify-center gap-2 rounded-md border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50 disabled:opacity-50"
            >
              {scanning && <Loader className="h-4 w-4 animate-spin" />}
              {scanning ? 'Scanning…' : 'Scan Directory'}
            </button>
            {scanResult && (
              <p className="text-sm text-gray-600">
                Found <strong>{scanResult.new}</strong> new file{scanResult.new !== 1 ? 's' : ''}.
                {scanResult.skipped > 0 && ` ${scanResult.skipped} skipped (already in archive).`}
              </p>
            )}
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setStep(2)}
                className="flex-1 rounded-md border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50"
              >
                Back
              </button>
              <button
                onClick={handleFinish}
                className="flex-1 flex items-center justify-center gap-2 rounded-md bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700"
              >
                <CheckCircle className="h-4 w-4" />
                {scanResult ? 'Go to Library' : 'Skip for Now'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
