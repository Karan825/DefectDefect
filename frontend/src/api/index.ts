import api from './client'
import type {
  TrainingConfig, TrainingJob, TrainingProgress,
  TrainedModel, ModelListItem, DashboardStats,
  PredictionResponse, PredictionRecord,
} from '../types'

export const trainingApi = {
  start: (config: TrainingConfig) =>
    api.post<TrainingJob>('/train', config).then(r => r.data),

  listJobs: () => api.get<TrainingJob[]>('/training/jobs').then(r => r.data),

  getStatus: (jobId: number) =>
    api.get<TrainingProgress>(`/training/status/${jobId}`).then(r => r.data),
}

export const modelsApi = {
  list: () => api.get<ModelListItem[]>('/models').then(r => r.data),

  get: (id: number) => api.get<TrainedModel>(`/models/${id}`).then(r => r.data),

  activate: (id: number) => api.post<TrainedModel>(`/models/${id}/activate`).then(r => r.data),

  rename: (id: number, name: string) =>
    api.patch<TrainedModel>(`/models/${id}`, { name }).then(r => r.data),

  delete: (id: number) => api.delete(`/models/${id}`),

  downloadUrl: (id: number) => `/api/v1/models/${id}/download`,
}

export const predictionApi = {
  predict: (file: File, operatorName?: string) => {
    const form = new FormData()
    form.append('file', file)
    if (operatorName) form.append('operator_name', operatorName)
    return api.post<PredictionResponse>(
      '/predict',
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    ).then(r => r.data)
  },

  history: (params?: { search?: string; operator?: string; limit?: number; offset?: number }) =>
    api.get<PredictionRecord[]>('/history', { params }).then(r => r.data),

  stats: () => api.get('/history/stats').then(r => r.data),
}

export const dashboardApi = {
  stats: () => api.get<DashboardStats>('/dashboard/stats').then(r => r.data),
}
