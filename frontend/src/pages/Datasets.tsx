import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Database, Trash2, Eye, Calendar, Image as ImageIcon, Tag, Layers, X, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { datasetsApi } from '@/api/datasets'
import { formatDate } from '@/lib/utils'

export default function Datasets() {
  const qc = useQueryClient()
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({ name: '', description: '' })

  const { data: datasets = [], isLoading } = useQuery({
    queryKey: ['datasets'],
    queryFn: datasetsApi.list,
  })

  const createMutation = useMutation({
    mutationFn: () => datasetsApi.create(form.name, form.description || undefined),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['datasets'] })
      setShowCreate(false)
      setForm({ name: '', description: '' })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => datasetsApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['datasets'] }),
  })

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-400 uppercase tracking-wider mb-1">
            <Database className="w-4 h-4" /> Data Management
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Vision Datasets
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Create datasets, add class folders, and upload image samples
          </p>
        </div>

        <button
          onClick={() => setShowCreate(true)}
          className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-2"
        >
          <Plus size={18} /> Create New Dataset
        </button>
      </div>

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-md rounded-2xl glass-panel p-6 shadow-2xl border border-slate-700/80 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-400" /> Create Dataset
              </h2>
              <button
                onClick={() => setShowCreate(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                  Dataset Name *
                </label>
                <input
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Food Moisture Defect Dataset"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                  Description
                </label>
                <textarea
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Describe dataset purpose, target classes, or inspection parameters..."
                  rows={3}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl text-slate-300 bg-slate-800 hover:bg-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => createMutation.mutate()}
                disabled={!form.name || createMutation.isPending}
                className="px-5 py-2 text-xs font-semibold rounded-xl text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-50 transition-all shadow-md shadow-blue-500/20"
              >
                {createMutation.isPending ? 'Creating...' : 'Create Dataset'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dataset Grid */}
      {isLoading ? (
        <div className="flex justify-center py-20">
          <div className="w-10 h-10 border-3 border-blue-500 border-t-transparent rounded-full animate-spin shadow-lg shadow-blue-500/20" />
        </div>
      ) : datasets.length === 0 ? (
        <div className="text-center py-20 rounded-2xl glass-panel p-8 shadow-xl border border-slate-800">
          <div className="w-16 h-16 rounded-2xl bg-blue-500/10 text-blue-400 flex items-center justify-center mx-auto mb-4 border border-blue-500/20 shadow-inner">
            <Layers size={32} />
          </div>
          <h3 className="text-lg font-bold text-white mb-1">No Datasets Created Yet</h3>
          <p className="text-sm text-slate-400 max-w-sm mx-auto mb-6">
            Get started by creating your first dataset to organize image categories for training.
          </p>
          <button
            onClick={() => setShowCreate(true)}
            className="px-5 py-2.5 text-xs font-semibold rounded-xl text-white bg-blue-600 hover:bg-blue-500 inline-flex items-center gap-2 shadow-lg shadow-blue-500/25"
          >
            <Plus size={16} /> Create Dataset
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {datasets.map(ds => (
            <div
              key={ds.id}
              className="rounded-2xl glass-panel glass-panel-hover p-6 shadow-xl relative flex flex-col justify-between group border border-slate-800/80"
            >
              <div>
                <div className="flex items-start justify-between mb-4">
                  <div className="w-11 h-11 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center shadow-md">
                    <Database size={20} />
                  </div>
                  <button
                    onClick={() => {
                      if (confirm(`Delete dataset "${ds.name}"?`))
                        deleteMutation.mutate(ds.id)
                    }}
                    className="opacity-0 group-hover:opacity-100 p-2 text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all border border-transparent hover:border-rose-500/20"
                    title="Delete Dataset"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <h3 className="font-bold text-lg text-white truncate group-hover:text-blue-400 transition-colors mb-1">
                  {ds.name}
                </h3>
                {ds.description && (
                  <p className="text-xs text-slate-400 line-clamp-2 mb-4 leading-relaxed">
                    {ds.description}
                  </p>
                )}

                <div className="flex items-center gap-4 py-3 px-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80 mb-4">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                    <Tag size={14} className="text-blue-400" />
                    <span>{ds.num_classes} Classes</span>
                  </div>
                  <span className="text-slate-700">•</span>
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                    <ImageIcon size={14} className="text-emerald-400" />
                    <span>{ds.total_images} Samples</span>
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mb-4 font-mono">
                  <Calendar size={12} />
                  <span>Created {formatDate(ds.created_at)}</span>
                </div>

                <Link
                  to={`/datasets/${ds.id}`}
                  className="w-full py-2.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-blue-600 text-slate-200 hover:text-white border border-slate-700/80 hover:border-blue-500/50 transition-all flex items-center justify-center gap-2 shadow-md"
                >
                  <Eye size={15} /> Manage Classes & Images
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
