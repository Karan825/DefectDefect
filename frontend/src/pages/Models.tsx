import { useState } from 'react'
import type { Key } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  BoxIcon, Zap, Trash2, Download, Edit2, Check, X, Star, Sparkles, Layers,
} from 'lucide-react'
import { modelsApi } from '@/api'
import { formatDate, formatPct, backboneLabel } from '@/lib/utils'
import type { TrainedModel } from '@/types'

function ConfusionMatrix({ matrix, classNames }: { matrix: number[][], classNames: string[] }) {
  const max = Math.max(...matrix.flat(), 1)
  return (
    <div className="overflow-x-auto mt-4 p-3 rounded-xl bg-slate-950 border border-slate-800">
      <table className="text-xs w-full border-collapse">
        <thead>
          <tr>
            <th className="p-2 text-right text-slate-400 font-medium border-b border-slate-800">Predicted →</th>
            {classNames.map(n => (
              <th key={n} className="p-2 text-center font-bold text-slate-200 border-b border-slate-800 max-w-20 truncate">{n}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {matrix.map((row, i) => (
            <tr key={i}>
              <td className="p-2 text-right font-bold text-slate-300 border-r border-slate-800 max-w-20 truncate">{classNames[i]}</td>
              {row.map((val, j) => (
                <td key={j} className="p-2 text-center font-mono font-bold"
                  style={{
                    backgroundColor: i === j
                      ? `rgba(16, 185, 129, ${Math.max(0.15, val / max)})`
                      : `rgba(239, 68, 68, ${Math.max(0.05, (val / max) * 0.4)})`,
                    color: i === j ? '#34d399' : '#f87171',
                    borderRadius: '6px',
                  }}>
                  {val}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ModelCard({ model, onActivate, onDelete, onRename }: {
  model: TrainedModel
  onActivate: () => void
  onDelete: () => void
  onRename: (name: string) => void
  key?: Key
}) {
  const [renaming, setRenaming] = useState(false)
  const [newName, setNewName] = useState(model.name)
  const [expanded, setExpanded] = useState(false)

  return (
    <div
      className={`rounded-2xl glass-panel p-6 shadow-xl relative overflow-hidden transition-all duration-300 border ${
        model.is_active
          ? 'border-blue-500/60 shadow-blue-500/10 glow-active-card'
          : 'border-slate-800/80 hover:border-slate-700'
      }`}
    >
      {/* Active banner */}
      {model.is_active && (
        <div className="absolute top-0 right-0 left-0 bg-gradient-to-r from-blue-600/30 via-indigo-600/30 to-blue-600/30 border-b border-blue-500/30 px-4 py-1.5 text-[11px] font-bold text-blue-300 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
            </span>
            ACTIVE MODEL FOR INFERENCE
          </span>
          <Sparkles className="w-3.5 h-3.5 text-blue-300" />
        </div>
      )}

      <div className={model.is_active ? 'pt-4' : ''}>
        <div className="flex items-start justify-between mb-4">
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center border shadow-md ${
            model.is_active
              ? 'bg-blue-500/20 text-blue-400 border-blue-500/30'
              : 'bg-purple-500/10 text-purple-400 border-purple-500/20'
          }`}>
            <BoxIcon size={20} />
          </div>

          <div className="flex items-center gap-2">
            {!model.is_active && (
              <button
                onClick={onActivate}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white border border-blue-500/30 transition-all shadow"
              >
                <Zap size={13} /> Activate
              </button>
            )}
            <a
              href={modelsApi.downloadUrl(model.id)}
              className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              title="Download Weights (.pt)"
            >
              <Download size={15} />
            </a>
            <button
              onClick={onDelete}
              className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500/20 transition-colors"
              title="Delete Model"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>

        {/* Title */}
        {renaming ? (
          <div className="flex items-center gap-2 mb-3">
            <input
              autoFocus
              value={newName}
              onChange={e => setNewName(e.target.value)}
              className="flex-1 px-3 py-1.5 rounded-xl bg-slate-900 border border-blue-500 text-sm text-white outline-none"
            />
            <button onClick={() => { onRename(newName); setRenaming(false) }} className="p-1.5 text-emerald-400">
              <Check size={16} />
            </button>
            <button onClick={() => setRenaming(false)} className="p-1.5 text-slate-400">
              <X size={16} />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 mb-2">
            <h3 className="font-extrabold text-lg text-white truncate">{model.name}</h3>
            <button onClick={() => setRenaming(true)} className="text-slate-500 hover:text-slate-300">
              <Edit2 size={13} />
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-2 mb-4">
          <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
            {backboneLabel(model.backbone)}
          </span>
          <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 text-slate-300 border border-slate-700">
            {model.dataset_name}
          </span>
          <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 text-slate-300 border border-slate-700">
            {model.num_classes} classes
          </span>
        </div>

        {/* Metric Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          {[
            { label: 'Accuracy', value: formatPct(model.best_accuracy), color: 'text-emerald-400' },
            { label: 'F1 Score', value: formatPct(model.f1_score), color: 'text-blue-400' },
            { label: 'Precision', value: formatPct(model.precision), color: 'text-purple-400' },
            { label: 'Recall', value: formatPct(model.recall), color: 'text-amber-400' },
          ].map(m => (
            <div key={m.label} className="p-3 rounded-xl bg-slate-900/70 border border-slate-800/80 text-center">
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">{m.label}</p>
              <p className={`text-sm font-extrabold font-mono mt-0.5 ${m.color}`}>{m.value}</p>
            </div>
          ))}
        </div>

        <p className="text-[11px] text-slate-500 font-mono mb-3">
          Trained on {formatDate(model.created_at)}
        </p>

        {/* Confusion Matrix Accordion */}
        {model.confusion_matrix && (
          <div>
            <button
              onClick={() => setExpanded(v => !v)}
              className="text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors flex items-center gap-1.5"
            >
              <Layers size={13} />
              {expanded ? 'Hide Confusion Matrix' : 'View Confusion Matrix'}
            </button>

            {expanded && (
              <ConfusionMatrix matrix={model.confusion_matrix} classNames={model.class_names} />
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default function Models() {
  const qc = useQueryClient()

  const { data: models = [], isLoading } = useQuery({
    queryKey: ['models'],
    queryFn: modelsApi.list,
  })

  const { data: modelDetails } = useQuery({
    queryKey: ['model-details'],
    queryFn: async () => {
      const details = await Promise.all(models.map(m => modelsApi.get(m.id)))
      return details
    },
    enabled: models.length > 0,
  })

  const activateMutation = useMutation({
    mutationFn: (id: number) => modelsApi.activate(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['models'] }),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => modelsApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['models'] }),
  })

  const renameMutation = useMutation({
    mutationFn: ({ id, name }: { id: number; name: string }) => modelsApi.rename(id, name),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['models'] }),
  })

  const displayModels = modelDetails ?? models.map(m => ({ ...m, class_names: [], confusion_matrix: null })) as TrainedModel[]

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold text-blue-400 uppercase tracking-wider mb-1">
          <BoxIcon className="w-4 h-4" /> Neural Model Registry
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Trained Model Management
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Activate, inspect metrics, download weights, or delete trained vision models
        </p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <div className="w-10 h-10 border-3 border-blue-500 border-t-transparent rounded-full animate-spin shadow-lg shadow-blue-500/20" />
        </div>
      ) : displayModels.length === 0 ? (
        <div className="text-center py-20 rounded-2xl glass-panel p-8 shadow-xl border border-slate-800">
          <BoxIcon size={40} className="mx-auto mb-3 text-slate-600" />
          <h3 className="text-lg font-bold text-white mb-1">No Models Trained Yet</h3>
          <p className="text-sm text-slate-400">Launch a training run in the Training tab to generate a model checkpoint.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {displayModels.map(model => (
            <ModelCard
              key={model.id}
              model={model}
              onActivate={() => activateMutation.mutate(model.id)}
              onDelete={() => {
                if (confirm(`Delete model "${model.name}"?`))
                  deleteMutation.mutate(model.id)
              }}
              onRename={name => renameMutation.mutate({ id: model.id, name })}
            />
          ))}
        </div>
      )}
    </div>
  )
}
