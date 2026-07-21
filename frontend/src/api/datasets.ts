import api from './client'
import type { Dataset, DatasetListItem, DatasetClass, UploadResult } from '../types'

export const datasetsApi = {
  list: () => api.get<DatasetListItem[]>('/datasets').then(r => r.data),

  get: (id: number) => api.get<Dataset>(`/datasets/${id}`).then(r => r.data),

  create: (name: string, description?: string) =>
    api.post<Dataset>('/datasets', { name, description }).then(r => r.data),

  update: (id: number, data: { name?: string; description?: string }) =>
    api.patch<Dataset>(`/datasets/${id}`, data).then(r => r.data),

  delete: (id: number) => api.delete(`/datasets/${id}`),

  createClass: (datasetId: number, name: string) =>
    api.post<DatasetClass>(`/datasets/${datasetId}/classes`, { name }).then(r => r.data),

  renameClass: (classId: number, name: string) =>
    api.patch<DatasetClass>(`/datasets/classes/${classId}`, { name }).then(r => r.data),

  deleteClass: (classId: number) => api.delete(`/datasets/classes/${classId}`),

  uploadImages: (classId: number, files: File[]) => {
    const form = new FormData()
    files.forEach(f => form.append('files', f))
    return api.post<UploadResult>(
      `/datasets/classes/${classId}/images`,
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    ).then(r => r.data)
  },

  uploadZip: (classId: number, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return api.post<UploadResult>(
      `/datasets/classes/${classId}/images/zip`,
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    ).then(r => r.data)
  },

  deleteImage: (imageId: number) => api.delete(`/datasets/images/${imageId}`),
}
