import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { History as HistoryIcon, Search, Image, Clock, User } from 'lucide-react'
import { predictionApi } from '@/api'
import { formatDate, formatConfidence, formatMs } from '@/lib/utils'

export default function History() {
  const [search, setSearch] = useState('')
  const [operator, setOperator] = useState('')
  const [offset, setOffset] = useState(0)
  const limit = 20

  const { data: records = [], isLoading } = useQuery({
    queryKey: ['history', search, operator, offset],
    queryFn: () => predictionApi.history({
      search: search || undefined,
      operator: operator || undefined,
      limit,
      offset,
    }),
    placeholderData: prev => prev,
  })

  const confColor = (c: number) => c > 0.8 ? '#34d399' : c > 0.5 ? '#fbbf24' : '#f87171'

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold text-blue-400 uppercase tracking-wider mb-1">
          <HistoryIcon className="w-4 h-4" /> Inference Audit Trail
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Prediction History
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Historical log of all visual inspection predictions with filter & search capabilities
        </p>
      </div>

      {/* Search Bar & Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={search}
            onChange={e => { setSearch(e.target.value); setOffset(0) }}
            placeholder="Search prediction label or image filename..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-all"
          />
        </div>
        <div className="relative">
          <User size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={operator}
            onChange={e => { setOperator(e.target.value); setOffset(0) }}
            placeholder="Filter Operator..."
            className="pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-all sm:w-48"
          />
        </div>
      </div>

      {/* Data Table */}
      <div className="rounded-2xl glass-panel overflow-hidden shadow-xl border border-slate-800">
        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="w-10 h-10 border-3 border-blue-500 border-t-transparent rounded-full animate-spin shadow-lg shadow-blue-500/20" />
          </div>
        ) : records.length === 0 ? (
          <div className="text-center py-16">
            <HistoryIcon size={40} className="mx-auto mb-3 text-slate-600" />
            <p className="text-sm font-semibold text-slate-300">No predictions recorded</p>
            <p className="text-xs text-slate-400 mt-1">Predictions will be automatically cataloged here as you perform inferences.</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-900/80 border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="px-6 py-4">Sample</th>
                    <th className="px-6 py-4">Prediction Class</th>
                    <th className="px-6 py-4">Confidence Score</th>
                    <th className="px-6 py-4">Operator Tag</th>
                    <th className="px-6 py-4">Latency</th>
                    <th className="px-6 py-4">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-sm">
                  {records.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="px-6 py-3">
                        <div className="w-11 h-11 rounded-xl bg-slate-900 border border-slate-800 overflow-hidden flex items-center justify-center shadow">
                          {rec.image_url ? (
                            <img src={rec.image_url} alt={rec.original_filename} className="w-full h-full object-cover" />
                          ) : (
                            <Image size={18} className="text-slate-600" />
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-3">
                        <p className="font-bold text-white">{rec.predicted_class}</p>
                        <p className="text-xs text-slate-400 font-mono truncate max-w-[160px]">{rec.original_filename}</p>
                      </td>
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="h-2 w-20 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                            <div className="h-full rounded-full" style={{ width: `${rec.confidence * 100}%`, backgroundColor: confColor(rec.confidence) }} />
                          </div>
                          <span className="font-mono font-bold text-xs" style={{ color: confColor(rec.confidence) }}>
                            {formatConfidence(rec.confidence)}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-3 text-xs text-slate-300 font-medium">
                        {rec.operator_name ? (
                          <span className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-slate-200">
                            {rec.operator_name}
                          </span>
                        ) : '—'}
                      </td>
                      <td className="px-6 py-3 text-xs font-mono text-slate-400">
                        {formatMs(rec.inference_time_ms)}
                      </td>
                      <td className="px-6 py-3 text-xs text-slate-400 font-mono">
                        {formatDate(rec.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900/60 border-t border-slate-800">
              <p className="text-xs text-slate-400 font-mono">
                Showing entries {offset + 1} to {offset + records.length}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setOffset(o => Math.max(0, o - limit))}
                  disabled={offset === 0}
                  className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 disabled:opacity-40 transition-colors"
                >
                  Previous
                </button>
                <button
                  onClick={() => setOffset(o => o + limit)}
                  disabled={records.length < limit}
                  className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 disabled:opacity-40 transition-colors"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
