import { useState, useCallback } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useDropzone } from 'react-dropzone'
import { Upload, Crosshair, AlertCircle, Clock, CheckCircle2, User, Sparkles, Image as ImageIcon } from 'lucide-react'
import { predictionApi } from '@/api'
import { formatConfidence, formatMs } from '@/lib/utils'
import type { PredictionResponse } from '@/types'

export default function Predict() {
  const [operatorName, setOperatorName] = useState('')
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [result, setResult] = useState<PredictionResponse | null>(null)

  const mutation = useMutation({
    mutationFn: ({ file, op }: { file: File; op: string }) =>
      predictionApi.predict(file, op || undefined),
    onSuccess: data => setResult(data),
  })

  const onDrop = useCallback((accepted: File[]) => {
    if (!accepted.length) return
    const file = accepted[0]
    setPreviewUrl(URL.createObjectURL(file))
    setResult(null)
    mutation.mutate({ file, op: operatorName })
  }, [operatorName, mutation])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: 'image/*',
    maxFiles: 1,
  })

  const sortedProbs: [string, number][] = result
    ? (Object.entries(result.all_probabilities) as [string, number][]).sort((a, b) => b[1] - a[1])
    : []

  const topClass = result?.predicted_class
  const topConf = result?.confidence ?? 0

  const confColor = topConf > 0.8 ? '#34d399' : topConf > 0.5 ? '#fbbf24' : '#f87171'

  return (
    <div className="space-y-8 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-400 uppercase tracking-wider mb-1">
            <Crosshair className="w-4 h-4" /> Live Vision Inference
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Defect Prediction Target
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Upload or drag-and-drop a sample image to analyze using the active model
          </p>
        </div>

        <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800">
          <User className="w-4 h-4 text-blue-400" />
          <input
            value={operatorName}
            onChange={e => setOperatorName(e.target.value)}
            placeholder="Operator Tag (Optional)"
            className="bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none w-40 font-medium"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Upload Zone */}
        <div className="lg:col-span-6 space-y-4">
          <div
            {...getRootProps()}
            className={`rounded-2xl border-2 border-dashed transition-all min-h-[380px] flex flex-col items-center justify-center p-8 text-center cursor-pointer relative overflow-hidden ${
              isDragActive
                ? 'border-blue-500 bg-blue-500/10 shadow-xl shadow-blue-500/10'
                : 'border-slate-800 hover:border-slate-700 bg-slate-900/50 hover:bg-slate-900/80 glass-panel'
            }`}
          >
            <input {...getInputProps()} />

            {previewUrl ? (
              <div className="relative w-full h-full flex flex-col items-center justify-center space-y-4">
                <div className="relative rounded-xl overflow-hidden border border-slate-700 shadow-2xl max-h-64 max-w-full">
                  <img
                    src={previewUrl}
                    alt="Preview"
                    className="max-h-64 w-auto object-contain"
                  />
                  <div className="absolute top-2 right-2 px-2 py-1 rounded-md bg-black/70 backdrop-blur-md text-[10px] font-mono text-slate-300">
                    Target Image
                  </div>
                </div>
                <p className="text-xs text-slate-400 font-medium">Click or drag a new image to re-run</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center mx-auto shadow-inner">
                  <Upload size={30} />
                </div>
                <div>
                  <p className="font-bold text-base text-white mb-1">
                    {isDragActive ? 'Drop image here for prediction' : 'Drag & Drop Sample Image'}
                  </p>
                  <p className="text-xs text-slate-400">
                    Supports JPG, PNG, WEBP & BMP formats
                  </p>
                </div>
              </div>
            )}
          </div>

          {mutation.isPending && (
            <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs font-semibold text-blue-400 flex items-center justify-center gap-3">
              <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
              Running Neural Network Inference...
            </div>
          )}

          {mutation.isError && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs font-semibold text-rose-400 flex items-center gap-2">
              <AlertCircle size={16} />
              {mutation.error?.message}
            </div>
          )}
        </div>

        {/* Inference Results Panel */}
        <div className="lg:col-span-6 rounded-2xl glass-panel p-6 shadow-xl border border-slate-800 flex flex-col justify-between">
          {!result ? (
            <div className="flex flex-col items-center justify-center min-h-[380px] text-center p-6">
              <Crosshair size={44} className="text-slate-600 mb-3" />
              <h3 className="text-base font-bold text-white mb-1">Awaiting Sample Upload</h3>
              <p className="text-xs text-slate-400 max-w-xs">
                Upload an inspection image to view predicted defect classification and class probabilities.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <h2 className="font-bold text-sm text-white flex items-center gap-2">
                  <Sparkles size={16} className="text-blue-400" /> Inference Output
                </h2>
                <div className="flex items-center gap-1.5 text-xs text-slate-400 font-mono">
                  <Clock size={13} className="text-blue-400" />
                  <span>{formatMs(result.inference_time_ms)}</span>
                </div>
              </div>

              {/* Primary Prediction Banner */}
              <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 text-center space-y-3 shadow-inner">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Top Class Match
                </p>
                <h3 className="text-3xl font-extrabold text-white tracking-tight">
                  {topClass}
                </h3>
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-800 border border-slate-700">
                  <CheckCircle2 size={16} style={{ color: confColor }} />
                  <span className="text-sm font-extrabold font-mono" style={{ color: confColor }}>
                    {formatConfidence(topConf)} Confidence
                  </span>
                </div>
              </div>

              {/* Class Probability Distribution */}
              <div className="space-y-3.5 pt-2">
                <p className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  Class Probability Distribution
                </p>

                <div className="space-y-3">
                  {sortedProbs.map(([cls, prob]) => (
                    <div key={cls} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span className={cls === topClass ? 'text-white font-bold' : 'text-slate-400'}>
                          {cls}
                        </span>
                        <span className="font-mono text-slate-300">
                          {formatConfidence(prob)}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-900 overflow-hidden p-0.5 border border-slate-800">
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{
                            width: `${prob * 100}%`,
                            background: cls === topClass
                              ? `linear-gradient(90deg, #3b82f6, ${confColor})`
                              : '#374151',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
