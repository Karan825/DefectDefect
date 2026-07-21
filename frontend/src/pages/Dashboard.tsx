import { useQuery } from '@tanstack/react-query'
import { Database, BoxIcon, Crosshair, TrendingUp, Activity, ArrowRight, Sparkles, Layers, Cpu, CheckCircle2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import StatCard from '@/components/StatCard'
import { dashboardApi } from '@/api'
import { formatDate, formatPct, statusColor, backboneLabel } from '@/lib/utils'

export default function Dashboard() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: dashboardApi.stats,
    refetchInterval: 5000,
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-blue-500 border-t-transparent rounded-full animate-spin shadow-lg shadow-blue-500/20" />
          <p className="text-sm font-medium text-slate-400">Loading Intelligence Dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Hero Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-blue-950/40 to-slate-900 p-8 border border-slate-800/80 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none transform translate-x-1/3 -translate-y-1/3" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-xs font-semibold text-blue-400">
              <Sparkles className="w-3.5 h-3.5" /> Real-time Defect Detection
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight sm:text-4xl">
              Vision Defect <span className="text-gradient-blue">Intelligence</span>
            </h1>
            <p className="text-sm text-slate-400 max-w-xl">
              Deep learning industrial automated visual inspection. Train custom transfer learning models, run instant predictions, and track operational metrics.
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <Link
              to="/predict"
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold text-sm shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 hover:scale-[1.02] transition-all flex items-center gap-2"
            >
              <Crosshair className="w-4 h-4" /> Run Quick Prediction
            </Link>
            <Link
              to="/training"
              className="px-5 py-3 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-slate-200 font-semibold text-sm transition-all flex items-center gap-2"
            >
              <Cpu className="w-4 h-4 text-blue-400" /> Train Model
            </Link>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Active Datasets"
          value={stats?.datasets_count ?? 0}
          subtitle="Configured image sets"
          icon={<Database size={22} />}
          accent="blue"
        />
        <StatCard
          title="Trained Models"
          value={stats?.models_count ?? 0}
          subtitle="Ready for deployment"
          icon={<BoxIcon size={22} />}
          accent="purple"
        />
        <StatCard
          title="Total Predictions"
          value={stats?.predictions_count ?? 0}
          subtitle="Inferences recorded"
          icon={<Crosshair size={22} />}
          accent="cyan"
        />
        <StatCard
          title="Peak Accuracy"
          value={stats?.latest_accuracy != null ? formatPct(stats.latest_accuracy) : '—'}
          subtitle="Active model accuracy"
          icon={<TrendingUp size={22} />}
          accent="green"
        />
      </div>

      {/* Main Grid Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Recent Jobs */}
        <div className="lg:col-span-7 rounded-2xl glass-panel p-6 shadow-xl relative overflow-hidden">
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800/80">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
                <Activity size={18} />
              </div>
              <div>
                <h2 className="font-bold text-base text-white">Recent Training Pipeline Jobs</h2>
                <p className="text-xs text-slate-400">Background training activity</p>
              </div>
            </div>
            <Link to="/training" className="text-xs font-semibold text-blue-400 hover:text-blue-300 flex items-center gap-1 bg-blue-500/10 px-3 py-1.5 rounded-lg border border-blue-500/20 transition-all">
              View all <ArrowRight size={14} />
            </Link>
          </div>

          {!stats?.recent_jobs?.length ? (
            <div className="text-center py-12 px-4 rounded-xl bg-slate-900/50 border border-slate-800/80">
              <Layers size={40} className="mx-auto mb-3 text-slate-600" />
              <p className="text-sm font-semibold text-slate-300">No training jobs recorded</p>
              <p className="text-xs text-slate-400 mt-1 mb-4">Launch your first neural network training run</p>
              <Link to="/training" className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg inline-flex items-center gap-1.5 shadow-md shadow-blue-500/20">
                <Cpu size={14} /> Start Training Now
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {stats.recent_jobs.map(job => (
                <div key={job.id}
                  className="flex items-center justify-between p-4 rounded-xl bg-slate-900/60 border border-slate-800/80 hover:border-blue-500/30 transition-all group">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-blue-400 font-mono text-xs font-bold border border-slate-700/50 group-hover:border-blue-500/40">
                      #{job.id}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">
                        {job.model_name}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                        <span className="font-medium text-slate-300">{backboneLabel(job.backbone)}</span>
                        <span>•</span>
                        <span>{formatDate(job.created_at)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {job.best_val_accuracy != null && (
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block font-medium">Best Acc</span>
                        <span className="text-sm font-bold font-mono text-emerald-400">
                          {formatPct(job.best_val_accuracy)}
                        </span>
                      </div>
                    )}
                    <span className={`badge ${statusColor(job.status)}`}>
                      {job.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Workflow Cards */}
        <div className="lg:col-span-5 rounded-2xl glass-panel p-6 shadow-xl flex flex-col justify-between">
          <div>
            <h2 className="font-bold text-base text-white mb-1">Platform Workflow</h2>
            <p className="text-xs text-slate-400 mb-6">Quick shortcuts to platform functions</p>

            <div className="space-y-3.5">
              {[
                { to: '/datasets', label: '1. Create Dataset', desc: 'Upload single images or ZIP archives per class', icon: Database, color: 'from-blue-500 to-indigo-600' },
                { to: '/training', label: '2. Train Model', desc: 'Configure backbone, learning rate & epochs', icon: Cpu, color: 'from-purple-500 to-indigo-600' },
                { to: '/models', label: '3. Activate Model', desc: 'Select active model checkpoint for prediction', icon: BoxIcon, color: 'from-emerald-500 to-teal-600' },
                { to: '/predict', label: '4. Run Prediction', desc: 'Drag-and-drop defect detection & metrics', icon: Crosshair, color: 'from-cyan-500 to-blue-600' },
              ].map(({ to, label, desc, icon: Icon, color }) => (
                <Link key={to} to={to}
                  className="flex items-center gap-4 p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80 hover:border-slate-700 hover:bg-slate-800/40 transition-all group">
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-tr ${color} flex items-center justify-center text-white flex-shrink-0 shadow-md`}>
                    <Icon size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white group-hover:text-blue-300 transition-colors">{label}</p>
                    <p className="text-xs text-slate-400 truncate mt-0.5">{desc}</p>
                  </div>
                  <ArrowRight size={16} className="text-slate-600 group-hover:text-blue-400 group-hover:translate-x-1 transition-all" />
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> PyTorch Transfer Learning Engine</span>
          </div>
        </div>
      </div>
    </div>
  )
}
