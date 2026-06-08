# ChurnGuard AI: Customer Churn Prediction System with Supabase

🛡️ **ChurnGuard AI** is a complete, portfolio-ready customer churn prediction application. It utilizes **Python** for machine learning, **Supabase** (or local SQLite) as the database, and **Streamlit** for a premium analytics dashboard.

---

## 📁 Project Structure

```
customer-churn-prediction/
├── README.md                  # Setup and running instructions
├── requirements.txt           # Python library dependencies
├── .env.example               # Environment variables template
├── .gitignore                 # Files to ignore in git repository
├── sql/
│   └── schema.sql             # Supabase PostgreSQL tables setup DDL
├── src/
│   ├── __init__.py
│   ├── database.py            # Database client and local SQLite fallback
│   ├── data_ingestion.py      # Synthetic customer data generation & ingestion
│   ├── pipeline.py            # Feature engineering, model evaluation, and scoring
│   └── dashboard.py           # Streamlit dashboard and UI visualization
└── documentation/
    ├── github_project.md      # Detailed repository documentation
    └── resume_description.md  # Resume bullet points for portfolios
```

---

## ⚡ Quick Start (Instant Run with Local SQLite)

You can run the application immediately without setting up a Supabase database. The app automatically detects the absence of Supabase environment variables and creates a local SQLite database file `customer_churn.db` in your project root.

### 1. Set Up Virtual Environment & Dependencies

Open your terminal and run:

```bash
# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install requirements
pip install -r requirements.txt
```

### 2. Ingest Synthetic Customer Data

Generates 1,000 synthetic customers with realistic churn correlations and uploads them to the database:

```bash
python src/data_ingestion.py
```

### 3. Run the Machine Learning Pipeline

Trains Logistic Regression, Random Forest, and XGBoost models, saves performance metrics, and generates churn predictions for currently active customers:

```bash
python src/pipeline.py
```

### 4. Launch the Streamlit Dashboard

Start the local dashboard interface:

```bash
streamlit run src/dashboard.py
```

Streamlit will open in your web browser automatically (usually at `http://localhost:8501`).

---

## ☁️ Cloud Setup (Connecting to Supabase)

To use a live cloud database instead of SQLite:

1. **Create a Supabase Project**: Sign up for free at [supabase.com](https://supabase.com) and create a project.
2. **Execute Database Schema**:
   * In your Supabase dashboard, go to the **SQL Editor**.
   * Copy the entire contents of [sql/schema.sql](file:///C:/Users/Lenovo/.gemini/antigravity/scratch/customer-churn-prediction/sql/schema.sql) and paste them into the query editor.
   * Click **Run** to create the tables, relationships, and performance indexes.
3. **Configure Environment Variables**:
   * Create a copy of `.env.example` and rename it to `.env`:
     ```bash
     copy .env.example .env
     ```
   * Replace the placeholder variables with your project details (found under Project Settings > API in your Supabase dashboard):
     ```env
     SUPABASE_URL=https://your-project-id.supabase.co
     SUPABASE_KEY=your-supabase-anon-key-or-service-role-key
     ```
4. **Re-run the scripts**:
   * Running `python src/data_ingestion.py` will now write directly to your cloud Supabase database instead of SQLite!
   * Running `python src/pipeline.py` will pull the raw records, train the model, and upload predictions back to Supabase.
   * Launching `streamlit run src/dashboard.py` will query and display cloud records in real time.

---

## 🧪 Model Benchmarks

The Auto-ML pipeline evaluates three models on the customer data. The champion model is selected using **ROC-AUC**:

1. **XGBoost** (Champion - Average ROC-AUC: ~0.96)
2. **Random Forest** (Average ROC-AUC: ~0.95)
3. **Logistic Regression** (Average ROC-AUC: ~0.92)

Individualized customer retention playbooks are dynamically output in the UI matching identified churn drivers.
