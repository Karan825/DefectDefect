# DefectSight — Industrial Vision Defect Detection Platform

A full-stack defect detection platform powered by PyTorch transfer learning, FastAPI, React, and Tailwind CSS.

---

## Quick Start

### 1. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate   # Windows
# source venv/bin/activate  # Linux/Mac

# Install dependencies
pip install -r requirements.txt

# Copy env config
copy .env.example .env

# Start the API server
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The backend will:
- Auto-create `defect_detection.db` (SQLite) on first run
- Serve the API at `http://localhost:8000`
- Serve API docs at `http://localhost:8000/docs`

### 2. Frontend Setup

```bash
cd frontend

npm install
npm run dev
```

Frontend runs at `http://localhost:5173`

---

## Project Structure

```
defect-detection-platform/
├── backend/
│   ├── main.py                         # FastAPI app factory
│   ├── requirements.txt
│   ├── .env.example
│   ├── storage/                        # Uploaded images & model checkpoints
│   └── app/
│       ├── api/                        # FastAPI routers (thin controllers)
│       │   ├── dashboard.py
│       │   ├── datasets.py
│       │   ├── training.py
│       │   └── predict.py
│       ├── services/                   # Business logic
│       │   ├── dataset_service.py
│       │   ├── model_service.py
│       │   └── prediction_service.py
│       ├── repositories/               # Database access layer
│       │   ├── dataset_repo.py
│       │   ├── model_repo.py
│       │   └── prediction_repo.py
│       ├── ml/                         # All ML code
│       │   ├── models/classifier.py    # DefectClassifier (timm backbones)
│       │   ├── datasets/defect_dataset.py  # PyTorch Dataset
│       │   ├── training/
│       │   │   ├── trainer.py          # ModelTrainer (full training loop)
│       │   │   └── transforms.py       # Augmentation pipelines
│       │   └── inference/engine.py     # InferenceEngine singleton
│       ├── workers/runner.py           # Background job runner
│       ├── core/
│       │   ├── config.py               # Pydantic settings
│       │   ├── database.py             # SQLAlchemy async engine
│       │   └── storage.py              # Storage abstraction
│       ├── db/models.py                # SQLAlchemy ORM models
│       └── schemas/                    # Pydantic request/response schemas
│
└── frontend/
    ├── src/
    │   ├── api/                        # Typed API client
    │   ├── components/                 # Shared UI components
    │   ├── pages/                      # Route-level pages
    │   ├── types/                      # TypeScript interfaces
    │   └── lib/utils.ts                # Formatting utilities
    ├── vite.config.ts
    └── tsconfig.json
```

---

## Features

### Dataset Management
- Create datasets with name and description
- Add multiple classes per dataset
- Upload single images, multiple images, or ZIP archives
- Image preview grid with delete support
- Rename classes

### Model Training
- **Backbones**: EfficientNet-B0, ConvNeXt-Tiny, ViT-B/16, Swin-Tiny (via `timm`)
- Transfer learning: frozen backbone → train head → optional full fine-tune
- **Optimizer**: AdamW / Adam / SGD
- **Loss**: CrossEntropyLoss
- **Scheduler**: CosineAnnealingLR
- **Mixed Precision**: torch.cuda.amp (auto-detected)
- **Early Stopping**: configurable patience
- Real-time progress: epoch, train loss, val loss, val accuracy
- Best-checkpoint auto-save

### Model Management
- List all trained models with metrics
- Activate a model (only one active at a time)
- Download checkpoint (.pt file)
- Rename and delete

### Inference
- Drag-and-drop image upload
- Class probabilities with animated bars
- Confidence color coding (green/yellow/red)
- Inference time display

### History
- All predictions searchable by class, filename, or operator
- Image thumbnails
- Paginated table

---

## Configuration

Edit `backend/.env` to change settings:

```env
# Database (SQLite default, no setup needed)
DATABASE_URL=sqlite+aiosqlite:///./defect_detection.db

# PostgreSQL (production)
# DATABASE_URL=postgresql+asyncpg://user:password@localhost:5432/defect_detection

# Storage path
STORAGE_LOCAL_PATH=./storage

# CORS origins
CORS_ORIGINS=["http://localhost:5173"]
```

---

## Architecture Notes

### Clean Separation
- **Routers** (`api/`) — only parse HTTP, call services
- **Services** (`services/`) — business logic, no DB queries
- **Repositories** (`repositories/`) — all DB queries
- **ML** (`ml/`) — zero dependency on FastAPI or DB

### Future-Ready
- **Storage**: Swap `LocalStorageBackend` → `S3StorageBackend` with no API changes
- **Task queue**: Swap `runner.py` threading → Celery task in one file
- **Database**: Change `DATABASE_URL` from SQLite → PostgreSQL, run Alembic migrations
- **GPU**: Automatically used when CUDA is available; falls back to CPU
- **ONNX export**: Add to `InferenceEngine` without changing routers
- **Docker**: `uvicorn main:app` is the entrypoint — wrap in Dockerfile directly

---

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/dashboard/stats` | Dashboard aggregate stats |
| POST | `/api/v1/datasets` | Create dataset |
| GET | `/api/v1/datasets` | List datasets |
| GET | `/api/v1/datasets/{id}` | Get dataset with classes |
| DELETE | `/api/v1/datasets/{id}` | Delete dataset |
| POST | `/api/v1/datasets/{id}/classes` | Create class |
| POST | `/api/v1/datasets/classes/{id}/images` | Upload images |
| POST | `/api/v1/datasets/classes/{id}/images/zip` | Upload ZIP |
| POST | `/api/v1/train` | Start training |
| GET | `/api/v1/training/status/{job_id}` | Training progress |
| GET | `/api/v1/models` | List models |
| POST | `/api/v1/models/{id}/activate` | Activate model |
| GET | `/api/v1/models/{id}/download` | Download checkpoint |
| POST | `/api/v1/predict` | Run inference |
| GET | `/api/v1/history` | Prediction history |

Full Swagger docs: `http://localhost:8000/docs`
