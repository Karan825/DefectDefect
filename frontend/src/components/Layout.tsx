import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import { Bell, Activity, Search, Sparkles } from 'lucide-react'

export default function Layout() {
  return (
    <div className="flex min-h-screen bg-[#0b0f19] text-slate-100 font-sans selection:bg-blue-500 selection:text-white relative overflow-hidden">
      {/* Background subtle grid pattern */}
      <div className="fixed inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:24px_24px] opacity-30 pointer-events-none z-0" />

      {/* Sidebar */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex-1 ml-64 min-h-screen flex flex-col relative z-10">
        {/* Top App Bar */}
        <header className="sticky top-0 z-20 h-16 bg-[#0d1322]/80 backdrop-blur-md border-b border-slate-800/80 px-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5 text-blue-400" />
              <span>Industrial Inspection Suite</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-slate-300">
              <Activity className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
              <span>Inference Engine: Active</span>
            </div>

            <div className="w-px h-5 bg-slate-800" />

            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center font-bold text-xs text-white shadow-md shadow-blue-500/20 border border-blue-400/30">
                OP
              </div>
              <div className="text-left hidden sm:block">
                <p className="text-xs font-semibold text-white">Operator Session</p>
                <p className="text-[10px] text-slate-400">Station #01</p>
              </div>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-8">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
