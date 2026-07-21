import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Database, Cpu, BoxIcon, Crosshair,
  History, Settings, Zap, ChevronRight, ShieldCheck,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/datasets', icon: Database, label: 'Datasets' },
  { to: '/training', icon: Cpu, label: 'Training' },
  { to: '/models', icon: BoxIcon, label: 'Models' },
  { to: '/predict', icon: Crosshair, label: 'Predict' },
  { to: '/history', icon: History, label: 'History' },
  { to: '/settings', icon: Settings, label: 'Settings' },
]

export default function Sidebar() {
  const location = useLocation()

  return (
    <aside className="fixed top-0 left-0 h-screen w-64 flex flex-col z-30 bg-[#0d1322] border-r border-slate-800/80 shadow-2xl backdrop-blur-xl">

      {/* Brand Header */}
      <div className="flex items-center gap-3.5 px-6 py-6 border-b border-slate-800/80">
        <div className="relative flex items-center justify-center">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-500/25">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <span className="absolute -bottom-1 -right-1 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
          </span>
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <p className="font-bold text-base tracking-wide text-white font-sans">
              Defect<span className="text-blue-400">Sight</span>
            </p>
            <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">
              v1.0
            </span>
          </div>
          <p className="text-xs text-slate-400 font-medium tracking-tight mt-0.5 flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-emerald-400 inline" /> Vision Platform
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3.5 py-5 space-y-1.5 overflow-y-auto">
        <div className="px-3 pb-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          Main Navigation
        </div>
        {navItems.map(({ to, icon: Icon, label }) => {
          const isActive = to === '/'
            ? location.pathname === '/'
            : location.pathname.startsWith(to)

          return (
            <NavLink
              key={to}
              to={to}
              className={cn(
                'flex items-center gap-3.5 px-3.5 py-3 rounded-xl text-sm font-medium transition-all duration-200 group relative',
                isActive
                  ? 'bg-gradient-to-r from-blue-600/20 via-blue-600/10 to-transparent text-white font-semibold border border-blue-500/30 shadow-md shadow-blue-500/10'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 hover:border hover:border-slate-700/50'
              )}
            >
              {isActive && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-6 rounded-r-full bg-gradient-to-b from-blue-400 to-indigo-500 shadow-sm shadow-blue-400" />
              )}
              <Icon className={cn('w-5 h-5 flex-shrink-0 transition-transform duration-200 group-hover:scale-110', isActive ? 'text-blue-400' : 'text-slate-400 group-hover:text-slate-200')} />
              <span className="flex-1">{label}</span>
              {isActive && <ChevronRight className="w-4 h-4 text-blue-400/70" />}
            </NavLink>
          )
        })}
      </nav>

      {/* Footer System Status */}
      <div className="p-4 border-t border-slate-800/80 bg-slate-900/40">
        <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/80 border border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <div>
              <p className="text-xs font-semibold text-slate-200">System Ready</p>
              <p className="text-[10px] text-slate-400 font-mono">PyTorch CUDA / CPU</p>
            </div>
          </div>
          <span className="text-[10px] font-medium text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
            ONLINE
          </span>
        </div>
      </div>
    </aside>
  )
}
