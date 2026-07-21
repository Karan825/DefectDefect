import { useState, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useDropzone } from 'react-dropzone'
import {
  ArrowLeft, Plus, Upload, Trash2, FolderOpen,
  Image as ImageIcon, Edit2, X, Sparkles, Folder, Check,
} from 'lucide-react'
import { datasetsApi } from '@/api/datasets'

export default function DatasetDetail() {
  const { id } = useParams<{ id: string }>()
  const datasetId = Number(id)
  const qc = useQueryClient()

  const [activeClass, setActiveClass] = useState<number | null>(null)
  const [showAddClass, setShowAddClass] = useState(false)
  const [newClassName, setNewClassName] = useState('')
  const [renamingClass, setRenamingClass] = useState<{ id: number; name: string } | null>(null)

  const { data: dataset, isLoading } = useQuery({
    queryKey: ['dataset', datasetId],
    queryFn: () => datasetsApi.get(datasetId),
    refetchInterval: 3000,
  })

  const createClassMutation = useMutation({
    mutationFn: (name: string) => datasetsApi.createClass(datasetId, name),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['dataset', datasetId] })
      setShowAddClass(false)
      setNewClassName('')
    },
  })

  const renameClassMutation = useMutation({
    mutationFn: ({ classId, name }: { classId: number; name: string }) =>
      datasetsApi.renameClass(classId, name),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['dataset', datasetId] })
      setRenamingClass(null)
    },
  })

  const deleteClassMutation = useMutation({
    mutationFn: (classId: number) => datasetsApi.deleteClass(classId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['dataset', datasetId] })
      setActiveClass(null)
    },
  })

  const uploadImagesMutation = useMutation({
    mutationFn: ({ classId, files }: { classId: number; files: File[] }) =>
      datasetsApi.uploadImages(classId, files),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['dataset', datasetId] }),
  })

  const uploadZipMutation = useMutation({
    mutationFn: ({ classId, file }: { classId: number; file: File }) =>
      datasetsApi.uploadZip(classId, file),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['dataset', datasetId] }),
  })

  const deleteImageMutation = useMutation({
    mutationFn: (imageId: number) => datasetsApi.deleteImage(imageId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['dataset', datasetId] }),
  })

  // Dropzone for active class
  const onDrop = useCallback((accepted: File[]) => {
    if (!activeClass) return
    const zipFiles = accepted.filter(f => f.name.endsWith('.zip'))
    const imgFiles = accepted.filter(f => !f.name.endsWith('.zip'))
    if (imgFiles.length > 0) uploadImagesMutation.mutate({ classId: activeClass, files: imgFiles })
    if (zipFiles.length > 0) zipFiles.forEach(z => uploadZipMutation.mutate({ classId: activeClass, file: z }))
  }, [activeClass])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: 'image/*,.zip',
    disabled: !activeClass,
  })

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-10 h-10 border-3 border-blue-500 border-t-transparent rounded-full animate-spin shadow-lg shadow-blue-500/20" />
      </div>
    )
  }

  if (!dataset) return <div className="text-slate-400 p-8 text-center">Dataset not found.</div>

  const selectedClass = dataset.classes.find(c => c.id === activeClass)

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div className="flex items-center gap-4">
        <Link
          to="/datasets"
          className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 transition-all shadow-md"
        >
          <ArrowLeft size={18} />
        </Link>
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-400 uppercase tracking-wider">
            <span>Dataset Specification</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {dataset.name}
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {dataset.num_classes} Classes configured • {dataset.total_images} Total Samples uploaded
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Class Sidebar Column */}
        <div className="lg:col-span-4 rounded-2xl glass-panel p-6 shadow-xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h2 className="font-bold text-sm text-white flex items-center gap-2">
              <Folder size={16} className="text-blue-400" /> Defect Classes
            </h2>
            <button
              onClick={() => setShowAddClass(true)}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-md shadow-blue-500/20 transition-all flex items-center gap-1"
            >
              <Plus size={14} /> Add Class
            </button>
          </div>

          {showAddClass && (
            <div className="flex gap-2 p-2 bg-slate-900/90 rounded-xl border border-blue-500/40">
              <input
                autoFocus
                value={newClassName}
                onChange={e => setNewClassName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && newClassName && createClassMutation.mutate(newClassName)}
                placeholder="New Class Name..."
                className="flex-1 px-3 py-1.5 rounded-lg bg-slate-800 text-xs text-white placeholder-slate-500 outline-none"
              />
              <button
                onClick={() => newClassName && createClassMutation.mutate(newClassName)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white"
              >
                Add
              </button>
              <button
                onClick={() => { setShowAddClass(false); setNewClassName('') }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X size={14} />
              </button>
            </div>
          )}

          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
            {dataset.classes.map(cls => (
              <div
                key={cls.id}
                onClick={() => setActiveClass(cls.id === activeClass ? null : cls.id)}
                className={`flex items-center justify-between p-3.5 rounded-xl cursor-pointer transition-all group border ${
                  cls.id === activeClass
                    ? 'bg-blue-600/15 border-blue-500/50 shadow-md shadow-blue-500/10'
                    : 'bg-slate-900/50 border-slate-800/80 hover:bg-slate-800/40 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs ${
                    cls.id === activeClass
                      ? 'bg-blue-500 text-white shadow-sm'
                      : 'bg-slate-800 text-slate-400 group-hover:text-blue-400'
                  }`}>
                    <FolderOpen size={16} />
                  </div>
                  <div className="min-w-0">
                    <p className={`text-sm font-semibold truncate ${cls.id === activeClass ? 'text-blue-300' : 'text-slate-200'}`}>
                      {cls.name}
                    </p>
                    <p className="text-[11px] text-slate-400 font-mono">
                      {cls.image_count} images
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={e => { e.stopPropagation(); setRenamingClass({ id: cls.id, name: cls.name }) }}
                    className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800"
                    title="Rename"
                  >
                    <Edit2 size={13} />
                  </button>
                  <button
                    onClick={e => {
                      e.stopPropagation()
                      if (confirm(`Delete class "${cls.name}" and all its images?`))
                        deleteClassMutation.mutate(cls.id)
                    }}
                    className="p-1.5 text-rose-400 hover:text-rose-300 rounded-lg hover:bg-rose-500/10"
                    title="Delete Class"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}

            {dataset.classes.length === 0 && (
              <div className="text-center py-8 px-4 rounded-xl bg-slate-900/40 border border-slate-800/60">
                <Folder size={28} className="mx-auto mb-2 text-slate-600" />
                <p className="text-xs text-slate-400">No defect classes configured yet.</p>
              </div>
            )}
          </div>
        </div>

        {/* Main Image Grid Column */}
        <div className="lg:col-span-8 rounded-2xl glass-panel p-6 shadow-xl border border-slate-800">
          {!activeClass ? (
            <div className="flex flex-col items-center justify-center min-h-[400px] text-center p-8">
              <div className="w-16 h-16 rounded-2xl bg-blue-500/10 text-blue-400 flex items-center justify-center mb-4 border border-blue-500/20">
                <FolderOpen size={32} />
              </div>
              <h3 className="text-lg font-bold text-white mb-1">Select a Class Folder</h3>
              <p className="text-sm text-slate-400 max-w-sm">
                Click a class from the left list to upload single images or ZIP archives and preview samples.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div>
                  <h2 className="font-bold text-lg text-white flex items-center gap-2">
                    <span className="text-blue-400 font-mono text-sm">Class:</span> {selectedClass?.name}
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {selectedClass?.image_count} sample images uploaded
                  </p>
                </div>
              </div>

              {/* Upload Dropzone */}
              <div
                {...getRootProps()}
                className={`rounded-2xl border-2 border-dashed p-8 text-center cursor-pointer transition-all ${
                  isDragActive
                    ? 'border-blue-500 bg-blue-500/10 shadow-lg shadow-blue-500/10'
                    : 'border-slate-800 hover:border-slate-700 bg-slate-900/50 hover:bg-slate-900/80'
                }`}
              >
                <input {...getInputProps()} />
                <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center mx-auto mb-3 border border-blue-500/20">
                  <Upload size={22} />
                </div>
                <p className="text-sm font-semibold text-white mb-1">
                  {isDragActive ? 'Drop images or ZIP archive here' : 'Click or drag & drop files here'}
                </p>
                <p className="text-xs text-slate-400">
                  Supports single or multiple images (JPG, PNG, WEBP, BMP) & ZIP archives
                </p>
              </div>

              {(uploadImagesMutation.isPending || uploadZipMutation.isPending) && (
                <div className="flex items-center justify-center gap-3 py-3 px-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs font-semibold text-blue-400">
                  <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
                  Uploading and indexing images...
                </div>
              )}

              {/* Image Grid */}
              {selectedClass && selectedClass.images.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 max-h-[500px] overflow-y-auto pr-1">
                  {selectedClass.images.map(img => (
                    <div
                      key={img.id}
                      className="group relative rounded-xl overflow-hidden aspect-square bg-slate-900 border border-slate-800 hover:border-blue-500/50 shadow-md transition-all"
                    >
                      {img.url ? (
                        <img
                          src={img.url}
                          alt={img.filename}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-600">
                          <ImageIcon size={28} />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-slate-950/70 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-3">
                        <div className="flex justify-end">
                          <button
                            onClick={() => deleteImageMutation.mutate(img.id)}
                            className="p-1.5 rounded-lg bg-rose-600/90 text-white hover:bg-rose-500 transition-colors shadow"
                            title="Delete image"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                        <p className="text-[10px] text-slate-300 font-mono truncate">
                          {img.filename}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 px-4 rounded-xl bg-slate-900/40 border border-slate-800">
                  <ImageIcon size={32} className="mx-auto mb-2 text-slate-600" />
                  <p className="text-xs text-slate-400">No images in this class yet. Drag & drop files above.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Rename Modal */}
      {renamingClass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-sm rounded-2xl glass-panel p-6 shadow-2xl border border-slate-700">
            <h3 className="font-bold text-base text-white mb-4">
              Rename Class
            </h3>
            <input
              autoFocus
              defaultValue={renamingClass.name}
              onChange={e => setRenamingClass(r => r ? { ...r, name: e.target.value } : null)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-blue-500 mb-5"
            />
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setRenamingClass(null)}
                className="px-4 py-2 text-xs font-semibold rounded-xl text-slate-300 bg-slate-800 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={() => renameClassMutation.mutate({ classId: renamingClass.id, name: renamingClass.name })}
                className="px-4 py-2 text-xs font-semibold rounded-xl text-white bg-blue-600 hover:bg-blue-500 shadow-md shadow-blue-500/20"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
