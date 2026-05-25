import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Archive, CheckCircle, XCircle, Loader, ArrowRight, FolderOpen } from 'lucide-react'
import { projectsApi } from '../api/projects'
import { settingsApi } from '../api/settings'
import { mediaApi } from '../api/media'
import { utilApi } from '../api/util'
import { useLang } from '../i18n'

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
  const { t } = useLang()
  const navigate = useNavigate()
  const qc = useQueryClient()

  const [step, setStep] = useState<Step>(1)
  const [projectId, setProjectId] = useState('')
  const [projectName, setProjectName] = useState('')

  const [provider, setProvider] = useState('deepseek')
  const [apiKey, setApiKey] = useState('')
  const [testResult, setTestResult] = useState<{ ok: boolean; error?: string } | null>(null)
  const [testing, setTesting] = useState(false)

  const [scanDir, setScanDir] = useState('')
  const [scanResult, setScanResult] = useState<{ new: number; skipped: number } | null>(null)
  const [scanning, setScanning] = useState(false)
  const [picking, setPicking] = useState(false)

  const createMut = useMutation({
    mutationFn: () => projectsApi.create({ name: projectName.trim() }),
    onSuccess: proj => {
      setProjectId(proj.project_id)
      qc.invalidateQueries({ queryKey: ['projects'] })
      setStep(2)
    },
  })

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

  async function handlePickFolder() {
    setPicking(true)
    try {
      const res = await utilApi.pickFolder()
      if (res.path) setScanDir(res.path)
    } catch {
      // ignore — user can still type the path manually
    } finally {
      setPicking(false)
    }
  }

  async function handleScan() {
    setScanning(true)
    setScanResult(null)
    try {
      const res = await mediaApi.scan(projectId, scanDir)
      setScanResult({ new: res.counts.new ?? 0, skipped: res.counts.skipped ?? 0 })
      qc.invalidateQueries({ queryKey: ['media'] })
    } catch {
      setScanResult({ new: 0, skipped: 0 })
    } finally {
      setScanning(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white rounded-xl shadow-sm border border-gray-200 p-8">
        <div className="flex items-center gap-2 mb-6">
          <Archive className="h-6 w-6 text-violet-600" />
          <h1 className="text-lg font-semibold">{t('setup.welcome')}</h1>
        </div>

        <StepIndicator current={step} />

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <h2 className="font-medium text-gray-900 mb-1">{t('setup.step1Title')}</h2>
              <p className="text-sm text-gray-500">{t('setup.step1Hint')}</p>
            </div>
            <input
              value={projectName}
              onChange={e => setProjectName(e.target.value)}
              placeholder={t('setup.step1Placeholder')}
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
              {t('setup.createProject')}
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <h2 className="font-medium text-gray-900 mb-1">{t('setup.step2Title')}</h2>
              <p className="text-sm text-gray-500">{t('setup.step2Hint')}</p>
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
                {t('setup.testConn')}
              </button>
              {testResult && (
                <span className={`flex items-center gap-1 text-sm ${testResult.ok ? 'text-green-600' : 'text-red-600'}`}>
                  {testResult.ok ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                  {testResult.ok ? t('setup.connected') : (testResult.error ?? 'Failed')}
                </span>
              )}
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={() => setStep(1)} className="flex-1 rounded-md border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50">
                {t('common.back')}
              </button>
              <button
                onClick={handleSaveLlm}
                disabled={provider === 'deepseek' && !apiKey && !testResult?.ok}
                className="flex-1 flex items-center justify-center gap-2 rounded-md bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-50"
              >
                <ArrowRight className="h-4 w-4" />
                {t('setup.continue')}
              </button>
            </div>
            {provider === 'stub' && (
              <p className="text-xs text-gray-400">{t('setup.stubHint')}</p>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div>
              <h2 className="font-medium text-gray-900 mb-1">{t('setup.step3Title')}</h2>
              <p className="text-sm text-gray-500">{t('setup.step3Hint')}</p>
            </div>
            <div className="flex items-center rounded-md border border-gray-300 focus-within:ring-2 focus-within:ring-violet-500 overflow-hidden">
              <input
                value={scanDir}
                onChange={e => setScanDir(e.target.value)}
                placeholder="/Users/you/Videos"
                className="flex-1 px-3 py-2 text-sm outline-none"
                autoFocus
              />
              <button
                type="button"
                onClick={handlePickFolder}
                disabled={picking}
                className="flex items-center gap-1 border-l border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-50 whitespace-nowrap"
              >
                <FolderOpen className="h-4 w-4" />
                {picking ? '…' : t('library.browse')}
              </button>
            </div>
            <button
              onClick={handleScan}
              disabled={scanning || !scanDir.trim()}
              className="w-full flex items-center justify-center gap-2 rounded-md border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50 disabled:opacity-50"
            >
              {scanning && <Loader className="h-4 w-4 animate-spin" />}
              {scanning ? t('library.scanning') : t('setup.scanDir')}
            </button>
            {scanResult && (
              <p className="text-sm text-gray-600">
                {t('setup.foundFiles')} <strong>{scanResult.new}</strong> {t('setup.newFiles')}.
                {scanResult.skipped > 0 && ` ${scanResult.skipped} ${t('setup.skipped')}`}
              </p>
            )}
            <div className="flex gap-2 pt-2">
              <button onClick={() => setStep(2)} className="flex-1 rounded-md border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50">
                {t('common.back')}
              </button>
              <button
                onClick={() => navigate('/library')}
                className="flex-1 flex items-center justify-center gap-2 rounded-md bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700"
              >
                <CheckCircle className="h-4 w-4" />
                {scanResult ? t('setup.goLibrary') : t('setup.skipForNow')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
