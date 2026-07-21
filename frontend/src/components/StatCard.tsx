import { type ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface StatCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon: ReactNode
  accent?: 'blue' | 'green' | 'purple' | 'cyan'
  className?: string
}

const accentStyles = {
  blue:   { iconBg: 'bg-blue-500/10 text-blue-400 border-blue-500/20', glow: 'shadow-blue-500/10', hoverBorder: 'hover:border-blue-500/40' },
  green:  { iconBg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', glow: 'shadow-emerald-500/10', hoverBorder: 'hover:border-emerald-500/40' },
  purple: { iconBg: 'bg-purple-500/10 text-purple-400 border-purple-500/20', glow: 'shadow-purple-500/10', hoverBorder: 'hover:border-purple-500/40' },
  cyan:   { iconBg: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20', glow: 'shadow-cyan-500/10', hoverBorder: 'hover:border-cyan-500/40' },
}

export default function StatCard({
  title, value, subtitle, icon, accent = 'blue', className,
}: StatCardProps) {
  const style = accentStyles[accent]

  return (
    <div
      className={cn(
        'glass-panel glass-panel-hover rounded-2xl p-6 relative overflow-hidden flex flex-col justify-between shadow-xl border border-slate-800/80',
        style.glow, style.hoverBorder, className
      )}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            {title}
          </p>
          <p className="text-3xl font-extrabold text-white tracking-tight font-mono">
            {value}
          </p>
        </div>

        <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center border shadow-md', style.iconBg)}>
          {icon}
        </div>
      </div>

      {subtitle && (
        <p className="text-xs text-slate-400 font-medium mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between">
          <span>{subtitle}</span>
          <span className="w-1.5 h-1.5 rounded-full bg-slate-600 inline-block" />
        </p>
      )}
    </div>
  )
}
