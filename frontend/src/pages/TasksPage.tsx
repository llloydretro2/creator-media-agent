import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { XCircle, RotateCcw, CheckSquare } from 'lucide-react'
import { tasksApi } from '../api/tasks'
import type { ProcessingTask, TaskStatus } from '../types'

const STATUS_COLORS: Record<TaskStatus, string> = {
  pending: 'text-gray-500',
  running: 'text-blue-600',
  completed: 'text-green-600',
  failed: 'text-red-600',
  cancelled: 'text-gray-400',
}

function ProgressBar({ value }: { value: number | null }) {
  const pct = Math.round((value ?? 0) * 100)
  return (
    <div className="h-1.5 w-24 rounded-full bg-gray-200">
      <div
        className="h-1.5 rounded-full bg-violet-500 transition-all"
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

export function TasksPage() {
  const qc = useQueryClient()

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['tasks'],
    queryFn: tasksApi.list,
    refetchInterval: 3000,
  })

  const cancelMut = useMutation({
    mutationFn: tasksApi.cancel,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  })

  const retryMut = useMutation({
    mutationFn: tasksApi.retry,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  })

  const active = tasks.filter(t => t.status === 'pending' || t.status === 'running')
  const done = tasks.filter(t => t.status !== 'pending' && t.status !== 'running')

  if (isLoading) return <div className="p-6 text-sm text-gray-500">Loading…</div>

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-xl font-semibold">Processing Tasks</h1>

      {tasks.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 p-12 text-center">
          <CheckSquare className="mx-auto h-8 w-8 text-gray-400 mb-2" />
          <p className="text-sm text-gray-500">No tasks yet.</p>
        </div>
      ) : (
        <>
          {active.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-sm font-semibold text-gray-700">Active ({active.length})</h2>
              <TaskTable tasks={active} onCancel={cancelMut.mutate} onRetry={retryMut.mutate} />
            </section>
          )}
          {done.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-sm font-semibold text-gray-700">History</h2>
              <TaskTable tasks={done} onCancel={cancelMut.mutate} onRetry={retryMut.mutate} />
            </section>
          )}
        </>
      )}
    </div>
  )
}

function TaskTable({
  tasks,
  onCancel,
  onRetry,
}: {
  tasks: ProcessingTask[]
  onCancel: (id: string) => void
  onRetry: (id: string) => void
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
      <table className="min-w-full divide-y divide-gray-200">
        <thead>
          <tr className="bg-gray-50">
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Progress</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Error</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {tasks.map((t: ProcessingTask) => (
            <tr key={t.task_id} className="hover:bg-gray-50">
              <td className="px-4 py-3 text-sm font-mono text-gray-700">{t.task_type}</td>
              <td className={`px-4 py-3 text-sm font-medium ${STATUS_COLORS[t.status]}`}>
                {t.status}
              </td>
              <td className="px-4 py-3">
                {t.status === 'running' && <ProgressBar value={t.progress} />}
              </td>
              <td className="px-4 py-3 text-xs text-red-500 max-w-xs truncate">
                {t.error_message}
              </td>
              <td className="px-4 py-3 text-right flex items-center justify-end gap-2">
                {(t.status === 'pending' || t.status === 'running') && (
                  <button onClick={() => onCancel(t.task_id)} title="Cancel" className="text-gray-400 hover:text-red-600">
                    <XCircle className="h-4 w-4" />
                  </button>
                )}
                {t.status === 'failed' && (
                  <button onClick={() => onRetry(t.task_id)} title="Retry" className="text-gray-400 hover:text-violet-600">
                    <RotateCcw className="h-4 w-4" />
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
