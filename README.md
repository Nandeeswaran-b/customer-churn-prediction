# ChurnGuard AI

ChurnGuard AI is a customer churn prediction platform with a FastAPI machine-learning backend and a React/Vite analytics dashboard. It supports Supabase PostgreSQL in production and SQLite for local development.

## Project Structure

```text
customer-churn-prediction/
├── backend/
│   ├── main.py                 # FastAPI application
│   ├── database.py             # Supabase client and SQLite fallback
│   ├── data_ingestion.py       # Synthetic customer data generation
│   ├── pipeline.py             # Training, evaluation, and scoring
│   └── model_artifacts/        # Model metrics and serialized model output
├── frontend/
│   ├── src/App.jsx             # React dashboard
│   └── package.json            # Vite scripts and frontend dependencies
├── sql/schema.sql              # Supabase database schema
├── render.yaml                 # Render backend deployment configuration
└── documentation/              # Project and resume documentation
```

## Features

- Customer churn risk scoring with Logistic Regression, Random Forest, and XGBoost
- Feature engineering and model comparison using ROC-AUC
- Explainable churn drivers for each customer
- Customer search, filtering, analytics, and risk segmentation
- Single-customer prediction simulator
- Customer creation and CSV upload workflows
- Supabase cloud database with local SQLite fallback
- Background ingestion and training endpoints

## Local Setup

### 1. Configure the backend

Create a virtual environment and install the backend dependencies:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
```

For macOS or Linux:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
```

The backend defaults to local SQLite when Supabase is not configured. To use Supabase, set these variables before starting the API:

```env
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_KEY=your-supabase-key
USE_LOCAL_SQLITE=false
```

Run the schema in [sql/schema.sql](sql/schema.sql) in the Supabase SQL Editor before using cloud mode.

### 2. Generate data and train the model

Run these commands from the repository root:

```powershell
python backend\data_ingestion.py
python backend\pipeline.py
```

The ingestion script creates synthetic customer records. The training script evaluates the available models, saves the best model under `backend/model_artifacts/`, and generates predictions for active customers.

### 3. Start the backend

```powershell
uvicorn main:app --reload --app-dir backend --port 8000
```

The API is available at `http://localhost:8000`. Interactive API documentation is available at `http://localhost:8000/docs`.

### 4. Start the frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

The Vite development server prints the local dashboard URL, normally `http://localhost:5173`.

For a deployed frontend, create `frontend/.env` with:

```env
VITE_API_URL=https://your-backend.example.com
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

Restart Vite after changing environment variables.

## API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/` | Health and database status |
| `GET` | `/metrics` | Model metrics and feature importance |
| `GET` | `/data/{table_name}` | Read local database tables |
| `POST` | `/predict` | Predict churn for customer features |
| `POST` | `/add_customer` | Add and score one customer |
| `POST` | `/upload` | Upload customer data from CSV |
| `POST` | `/ingest` | Start synthetic data ingestion |
| `POST` | `/train` | Start model training and scoring |

## Validation

Build the frontend before deployment:

```powershell
cd frontend
npm run build
```

## Deployment

- **Backend:** Render uses [render.yaml](render.yaml), installs `backend/requirements.txt`, and starts `backend/main.py` with Gunicorn.
- **Frontend:** Vercel uses `frontend/` as the project root and the Vite framework configuration in `frontend/vercel.json`.
- Configure the frontend environment variables with the public backend URL after deploying the backend.

## Model Notes

The pipeline compares Logistic Regression, Random Forest, and XGBoost. The model with the highest ROC-AUC is saved as `backend/model_artifacts/best_model.pkl`; metrics, feature importance, and feature settings are saved as JSON files beside it.

The included dataset is synthetic and intended for development and demonstration. Replace it with validated production data before using predictions for business decisions.