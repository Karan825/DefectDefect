import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts'
import { Play, Activity, ChevronDown, Cpu, Sliders, CheckCircle2, AlertTriangle, Layers } from 'lucide-react'
import { trainingApi } from '@/api'
import { datasetsApi } from '@/api/datasets'
import { formatDate, formatPct, statusColor, backboneLabel } from '@/lib/utils'
import type { TrainingConfig } from '@/types'

const defaultConfig: TrainingConfig = {
  dataset_id: 0,
  model_name: '',
  backbone: 'efficientnet_b0',
  optimizer: 'adamw',
  epochs: 20,
  batch_size: 32,
  learning_rate: 0.001,
  image_size: 224,
  val_split: 0.2,
  early_stopping_patience: 5,
  unfreeze_backbone: false,
}

export default function Training() {
  const [config, setConfig] = useState<TrainingConfig>(defaultConfig)
  const [activeJobId, setActiveJobId] = useState<number | null>(null)
  const [showConfig, setShowConfig] = useState(true)

  const { data: datasets = [] } = useQuery({
    queryKey: ['datasets'],
    queryFn: datasetsApi.list,
  })

  const { data: jobs = [], refetch: refetchJobs } = useQuery({
    queryKey: ['training-jobs'],
    queryFn: trainingApi.listJobs,
    refetchInterval: 3000,
  })

  const { data: progress } = useQuery({
    queryKey: ['training-progress', activeJobId],
    queryFn: () => trainingApi.getStatus(activeJobId!),
    enabled: !!activeJobId,
    refetchInterval: (q) => {
      const status = q.state.data?.status
      return status === 'running' || status === 'pending' ? 1500 : false
    },
  })

  const startMutation = useMutation({
    mutationFn: () => trainingApi.start(config),
    onSuccess: (job) => {
      setActiveJobId(job.id)
      setShowConfig(false)
      refetchJobs()
    },
  })

  const updateConfig = (key: keyof TrainingConfig, value: any) =>
    setConfig(c => ({ ...c, [key]: value }))

  const InputField = ({ label, field, type = 'text', min, max, step }: any) => (
    <div>
      <label className="block text-[11px] font-semibold text-slate-300 uppercase tracking-wider mb-1.5">{label}</label>
      <input
        type={type}
        value={(config as any)[field]}
        min={min} max={max} step={step}
        onChange={e => updateConfig(field, type === 'number' ? Number(e.target.value) : e.target.value)}
        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-mono transition-all"
      />
    </div>
  )

  const SelectField = ({ label, field, options }: any) => (
    <div>
      <label className="block text-[11px] font-semibold text-slate-300 uppercase tracking-wider mb-1.5">{label}</label>
      <select
        value={(config as any)[field]}
        onChange={e => updateConfig(field, e.target.value)}
        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all cursor-pointer">
        {options.map((o: any) => <option key={o.value} value={o.value} className="bg-slate-900 text-white">{o.label}</option>)}
      </select>
    </div>
  )

  const chartData = progress?.history?.epochs?.map((epoch, i) => ({
    epoch,
    train_loss: progress.history!.train_loss[i],
    val_loss: progress.history!.val_loss[i],
    val_acc: (progress.history!.val_acc[i] * 100).toFixed(1),
  })) ?? []

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold text-blue-400 uppercase tracking-wider mb-1">
          <Cpu className="w-4 h-4" /> Neural Network Pipeline
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Model Training & Fine-Tuning
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Configure Transfer Learning backbones, hyperparameters, and monitor real-time epoch metrics
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Config Panel */}
        <div className="lg:col-span-5 rounded-2xl glass-panel p-6 shadow-xl border border-slate-800 self-start">
          <button
            onClick={() => setShowConfig(v => !v)}
            className="w-full flex items-center justify-between pb-3 border-b border-slate-800">
            <h2 className="font-bold text-base text-white flex items-center gap-2">
              <Sliders size={18} className="text-blue-400" /> Training Setup
            </h2>
            <ChevronDown size={18} className={`transition-transform duration-200 text-slate-400 ${showConfig ? '' : '-rotate-90'}`} />
          </button>

          {showConfig && (
            <div className="pt-5 space-y-4">
              <SelectField
                label="Target Dataset *"
                field="dataset_id"
                options={[
                  { value: 0, label: '— Select a Dataset —' },
                  ...datasets.map(d => ({ value: d.id, label: `${d.name} (${d.total_images} images)` })),
                ]}
              />
              <InputField label="Model Name *" field="model_name" />

              <div className="grid grid-cols-2 gap-4">
                <SelectField
                  label="Backbone Architecture"
                  field="backbone"
                  options={[
                    { value: 'efficientnet_b0', label: 'EfficientNet-B0' },
                    { value: 'convnext_tiny', label: 'ConvNeXt-Tiny' },
                    { value: 'vit_base_patch16_224', label: 'ViT-B/16' },
                    { value: 'swin_tiny_patch4_window7_224', label: 'Swin-Tiny' },
                  ]}
                />
                <SelectField
                  label="Optimizer"
                  field="optimizer"
                  options={[
                    { value: 'adamw', label: 'AdamW' },
                    { value: 'adam', label: 'Adam' },
                    { value: 'sgd', label: 'SGD' },
                  ]}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <InputField label="Epochs" field="epochs" type="number" min={1} max={300} />
                <InputField label="Batch Size" field="batch_size" type="number" min={1} max={256} />
                <InputField label="Learning Rate" field="learning_rate" type="number" min={0.00001} max={0.1} step={0.0001} />
                <InputField label="Image Resolution" field="image_size" type="number" min={32} max={512} step={32} />
                <InputField label="Validation Split" field="val_split" type="number" min={0.05} max={0.5} step={0.05} />
                <InputField label="Early Stop Patience" field="early_stopping_patience" type="number" min={1} max={50} />
              </div>

              <label className="flex items-center gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800 cursor-pointer hover:border-slate-700 transition-colors">
                <input
                  type="checkbox"
                  checked={config.unfreeze_backbone}
                  onChange={e => updateConfig('unfreeze_backbone', e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 bg-slate-800 border-slate-700"
                />
                <span className="text-xs font-semibold text-slate-300">
                  Unfreeze backbone at midpoint (Fine-tuning)
                </span>
              </label>

              {startMutation.isError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs font-semibold text-rose-400 flex items-center gap-2">
                  <AlertTriangle size={16} />
                  {startMutation.error?.message}
                </div>
              )}

              <button
                onClick={() => startMutation.mutate()}
                disabled={!config.dataset_id || !config.model_name || startMutation.isPending}
                className="w-full py-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25"
              >
                <Play size={16} />
                {startMutation.isPending ? 'Launching Job...' : 'Start Background Training'}
              </button>
            </div>
          )}
        </div>

        {/* Progress & History Panel */}
        <div className="lg:col-span-7 space-y-6">
          {activeJobId && progress && (
            <div className="rounded-2xl glass-panel p-6 shadow-xl border border-slate-800 space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
                    <Activity size={18} className="animate-pulse" />
                  </div>
                  <div>
                    <h2 className="font-bold text-base text-white">Live Training Monitor</h2>
                    <p className="text-xs text-slate-400 font-mono">Job #{progress.job_id}</p>
                  </div>
                </div>
                <span className={`badge ${statusColor(progress.status)}`}>{progress.status}</span>
              </div>

              {/* Progress Bar */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-300">Epoch {progress.current_epoch} of {progress.total_epochs}</span>
                  <span className="text-blue-400 font-mono">{progress.progress_pct}%</span>
                </div>
                <div className="h-3 rounded-full bg-slate-900 border border-slate-800 overflow-hidden p-0.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 via-indigo-500 to-cyan-400 transition-all duration-500 shadow-sm"
                    style={{ width: `${progress.progress_pct}%` }}
                  />
                </div>
              </div>

              {/* Live Metric Cards */}
              <div className="grid grid-cols-3 gap-4">
                {[
                  { label: 'Train Loss', value: progress.train_loss?.toFixed(4) ?? '—', color: 'text-blue-400' },
                  { label: 'Val Loss', value: progress.val_loss?.toFixed(4) ?? '—', color: 'text-purple-400' },
                  { label: 'Val Accuracy', value: progress.val_accuracy ? formatPct(progress.val_accuracy) : '—', color: 'text-emerald-400' },
                ].map(m => (
                  <div key={m.label} className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 text-center">
                    <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">{m.label}</p>
                    <p className={`text-lg font-bold font-mono ${m.color}`}>{m.value}</p>
                  </div>
                ))}
              </div>

              {/* Loss / Accuracy Chart */}
              {chartData.length > 0 && (
                <div className="pt-2">
                  <p className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-3">
                    Epoch Metrics Trend
                  </p>
                  <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
                    <ResponsiveContainer width="100%" height={220}>
                      <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                        <XAxis dataKey="epoch" tick={{ fontSize: 11, fill: '#9ca3af' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#111827',
                            borderColor: '#374151',
                            borderRadius: '12px',
                            fontSize: '12px',
                            color: '#fff',
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                        <Line type="monotone" dataKey="train_loss" stroke="#60a5fa" dot={false} name="Train Loss" strokeWidth={2} />
                        <Line type="monotone" dataKey="val_loss" stroke="#a78bfa" dot={false} name="Val Loss" strokeWidth={2} />
                        <Line type="monotone" dataKey="val_acc" stroke="#34d399" dot={false} name="Val Accuracy %" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Jobs History Table */}
          <div className="rounded-2xl glass-panel p-6 shadow-xl border border-slate-800">
            <h2 className="font-bold text-base text-white mb-4 flex items-center gap-2">
              <Layers size={18} className="text-blue-400" /> Training History Logs
            </h2>
            {jobs.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">No background training jobs launched yet.</p>
            ) : (
              <div className="space-y-2.5">
                {jobs.map(job => (
                  <div
                    key={job.id}
                    onClick={() => setActiveJobId(job.id)}
                    className={`flex items-center justify-between p-4 rounded-xl cursor-pointer transition-all border ${
                      job.id === activeJobId
                        ? 'bg-blue-600/15 border-blue-500/50 shadow-md'
                        : 'bg-slate-900/50 border-slate-800 hover:bg-slate-800/40 hover:border-slate-700'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-white truncate">{job.model_name}</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {backboneLabel(job.backbone)} • {formatDate(job.created_at)}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      {job.best_val_accuracy != null && (
                        <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                          {formatPct(job.best_val_accuracy)}
                        </span>
                      )}
                      <span className={`badge ${statusColor(job.status)}`}>{job.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
