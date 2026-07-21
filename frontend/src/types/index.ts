// Dataset types
export interface Dataset {
  id: number
  name: string
  description: string | null
  num_classes: number
  total_images: number
  created_at: string
  updated_at: string
  classes: DatasetClass[]
}

export interface DatasetListItem {
  id: number
  name: string
  description: string | null
  num_classes: number
  total_images: number
  created_at: string
  updated_at: string
}

export interface DatasetClass {
  id: number
  name: string
  image_count: number
  created_at: string
  images: ClassImage[]
}

export interface ClassImage {
  id: number
  filename: string
  storage_path: string
  file_size: number | null
  uploaded_at: string
  url: string | null
}

export interface UploadResult {
  uploaded: number
  failed: number
  paths: string[]
}

// Training types
export type BackboneType = 'efficientnet_b0' | 'convnext_tiny' | 'vit_base_patch16_224' | 'swin_tiny_patch4_window7_224'
export type OptimizerType = 'adamw' | 'adam' | 'sgd'
export type TrainingStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled'

export interface TrainingConfig {
  dataset_id: number
  model_name: string
  backbone: BackboneType
  optimizer: OptimizerType
  epochs: number
  batch_size: number
  learning_rate: number
  image_size: number
  val_split: number
  early_stopping_patience: number
  unfreeze_backbone: boolean
}

export interface TrainingJob {
  id: number
  dataset_id: number
  model_name: string
  backbone: string
  optimizer: string
  epochs: number
  batch_size: number
  learning_rate: number
  image_size: number
  val_split: number
  status: TrainingStatus
  error_message: string | null
  created_at: string
  started_at: string | null
  completed_at: string | null
  best_val_accuracy: number | null
}

export interface TrainingProgress {
  job_id: number
  status: string
  current_epoch: number
  total_epochs: number
  train_loss: number | null
  val_loss: number | null
  val_accuracy: number | null
  progress_pct: number
  message: string
  history: TrainingHistory | null
}

export interface TrainingHistory {
  epochs: number[]
  train_loss: number[]
  val_loss: number[]
  val_acc: number[]
}

// Model types
export interface TrainedModel {
  id: number
  name: string
  backbone: string
  dataset_name: string
  num_classes: number
  class_names: string[]
  is_active: boolean
  best_accuracy: number | null
  precision: number | null
  recall: number | null
  f1_score: number | null
  confusion_matrix: number[][] | null
  created_at: string
  checkpoint_path: string | null
}

export interface ModelListItem {
  id: number
  name: string
  backbone: string
  dataset_name: string
  num_classes: number
  is_active: boolean
  best_accuracy: number | null
  created_at: string
}

// Prediction types
export interface PredictionResponse {
  predicted_class: string
  confidence: number
  all_probabilities: Record<string, number>
  inference_time_ms: number
  record_id: number
  image_url: string
}

export interface PredictionRecord {
  id: number
  model_id: number
  operator_name: string | null
  original_filename: string
  image_url: string | null
  predicted_class: string
  confidence: number
  all_probabilities: Record<string, number>
  inference_time_ms: number
  created_at: string
}

// Dashboard
export interface DashboardStats {
  datasets_count: number
  models_count: number
  predictions_count: number
  latest_accuracy: number | null
  running_jobs: number
  recent_jobs: Array<{
    id: number
    model_name: string
    status: TrainingStatus
    backbone: string
    created_at: string
    best_val_accuracy: number | null
  }>
}
