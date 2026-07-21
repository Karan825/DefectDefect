import { Settings as SettingsIcon, Server, Database, Cpu, ShieldCheck, Layers, CheckCircle2 } from 'lucide-react'

export default function Settings() {
  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold text-blue-400 uppercase tracking-wider mb-1">
          <SettingsIcon className="w-4 h-4" /> Platform Configuration
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          System Environment Settings
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Infrastructure parameters, active database connections, and neural backbone specifications
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[
          {
            icon: Server,
            title: 'FastAPI Backend',
            desc: 'REST API & background task worker',
            value: 'http://localhost:8000',
            status: 'Operational',
            accent: 'from-blue-600 to-indigo-600',
          },
          {
            icon: Database,
            title: 'Database Engine',
            desc: 'Async SQLAlchemy ORM',
            value: 'SQLite / PostgreSQL',
            status: 'Connected',
            accent: 'from-purple-600 to-indigo-600',
          },
          {
            icon: Cpu,
            title: 'Compute Accelerator',
            desc: 'PyTorch AMP mixed precision',
            value: 'Auto CUDA / CPU',
            status: 'Active',
            accent: 'from-emerald-600 to-teal-600',
          },
        ].map(({ icon: Icon, title, desc, value, status, accent }) => (
          <div key={title} className="rounded-2xl glass-panel p-6 shadow-xl border border-slate-800 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className={`w-11 h-11 rounded-xl bg-gradient-to-tr ${accent} flex items-center justify-center text-white shadow-md`}>
                  <Icon size={20} />
                </div>
                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  {status}
                </span>
              </div>
              <h3 className="font-bold text-base text-white">{title}</h3>
              <p className="text-xs text-slate-400 mt-0.5">{desc}</p>
            </div>

            <div className="pt-3 border-t border-slate-800/80">
              <code className="text-xs font-mono font-bold text-blue-400 block truncate">
                {value}
              </code>
            </div>
          </div>
        ))}
      </div>

      {/* Model Architectures */}
      <div className="rounded-2xl glass-panel p-6 shadow-xl border border-slate-800 space-y-4">
        <h2 className="font-bold text-base text-white flex items-center gap-2">
          <Layers size={18} className="text-blue-400" /> Supported Pre-trained Vision Backbones
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { name: 'EfficientNet-B0', key: 'efficientnet_b0', desc: 'Optimized compound scaling for high accuracy & low inference latency' },
            { name: 'ConvNeXt-Tiny', key: 'convnext_tiny', desc: 'Modernized pure convolutional network architecture' },
            { name: 'ViT-B/16', key: 'vit_base_patch16_224', desc: 'Vision Transformer with 16x16 patch embeddings' },
            { name: 'Swin-Tiny', key: 'swin_tiny_patch4_window7_224', desc: 'Hierarchical Shifted Window Vision Transformer' },
          ].map(b => (
            <div key={b.key} className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 hover:border-blue-500/30 transition-all">
              <div className="flex items-center justify-between mb-1">
                <h4 className="font-bold text-sm text-white">{b.name}</h4>
                <code className="text-[10px] font-mono text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">{b.key}</code>
              </div>
              <p className="text-xs text-slate-400 mt-1">{b.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-blue-950/30 to-slate-900 border border-slate-800 flex items-center justify-between text-xs text-slate-400">
        <span className="flex items-center gap-2 font-medium">
          <ShieldCheck className="w-4 h-4 text-emerald-400" /> DefectSight Inspection Suite v1.0.0
        </span>
        <span className="font-mono text-slate-500">FastAPI • PyTorch • React • Tailwind</span>
      </div>
    </div>
  )
}
