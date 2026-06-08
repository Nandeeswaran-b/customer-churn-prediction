# 🛡️ ChurnGuard AI: Customer Churn Prediction System with Supabase

ChurnGuard AI is an end-to-end Customer Churn Prediction & Retention platform. It pairs a **Supabase** cloud database with a **Python Machine Learning Pipeline** and an interactive **Streamlit Dashboard** to help customer success teams proactively prevent churn.

For flexibility, the project has a dual-mode database engine: it connects seamlessly to a cloud **Supabase** instance, or automatically falls back to a local **SQLite** database if credentials are not specified, making it instantly runnable.

## 🚀 Key Features

* **Cloud-Native Data Stack**: Integrated with Supabase (PostgreSQL) using the Python SDK. Includes full schemas, foreign-key relationships, and indexes.
* **Dual-Mode database**: Automatic failover from Supabase to local SQLite to ensure the application works out-of-the-box.
* **Synthetic Data Ingestor**: Script to generate realistic mock profiles and user activity containing mathematical correlations to feed ML models.
* **Auto-ML Pipeline**: Compares three models—**Logistic Regression**, **Random Forest**, and **XGBoost**—evaluating accuracy, precision, recall, F1, and ROC-AUC. Selects the best-performing model automatically.
* **Explainable Risk Scoring**: Generates individualized churn probability and lists key risk drivers (e.g. month-to-month contract, low logins, high ticket rates).
* **Dynamic Analytics UI**: Beautiful, interactive Streamlit dashboard built with modern CSS and Plotly.
* **AI Retention Playbooks**: Delivers actionable retention playbooks mapped to the unique churn drivers of selected customers.

---

## 🛠️ Architecture & System Design

```mermaid
graph TD
    A[data_ingestion.py] -->|1. Ingests Raw Data| B[(Supabase / SQLite)]
    B -->|2. Fetches Dataframes| C[pipeline.py]
    C -->|3. Feature Eng & Auto-ML| D[Model Selection]
    D -->|4. Saves Best Model & Metrics| E[src/model_artifacts/]
    C -->|5. Writes Active Churn Probabilities| B
    B -->|6. Queries Real-Time Records| F[dashboard.py]
    E -->|7. Loads Model Metrics & FI| F
    F -->|8. Visualizes Dashboard & Retention Plans| G[End User / Success Agent]
```

---

## 💾 Database Schema

The database is built on top of four relational tables:

### 1. `customers`
Stores demographic customer features:
* `id` (UUID, Primary Key)
* `first_name` (VARCHAR)
* `last_name` (VARCHAR)
* `email` (VARCHAR, Unique)
* `gender` (VARCHAR)
* `age` (INTEGER)
* `geography` (VARCHAR)

### 2. `subscriptions`
Stores plan info, billing, and the historical churn labels:
* `id` (UUID, Primary Key)
* `customer_id` (UUID, Foreign Key)
* `plan_name` (VARCHAR - Basic, Standard, Premium)
* `monthly_rate` (NUMERIC)
* `tenure_months` (INTEGER)
* `contract_type` (VARCHAR - Month-to-month, One year, Two year)
* `paperless_billing` (BOOLEAN)
* `payment_method` (VARCHAR)
* `has_churned` (BOOLEAN - **Target label**)

### 3. `customer_activity`
Tracks usage metrics:
* `id` (UUID, Primary Key)
* `customer_id` (UUID, Foreign Key)
* `activity_date` (DATE)
* `logins_last_30_days` (INTEGER)
* `support_tickets_opened` (INTEGER)
* `data_usage_gb` (NUMERIC)

### 4. `churn_predictions`
Stores prediction probability and details:
* `id` (UUID, Primary Key)
* `customer_id` (UUID, Foreign Key)
* `prediction_date` (TIMESTAMP)
* `churn_probability` (NUMERIC)
* `predicted_label` (INTEGER - 0/1)
* `risk_segment` (VARCHAR - Low, Medium, High)
* `model_version` (VARCHAR)
* `key_churn_drivers` (JSONB)

---

## 📈 Machine Learning Benchmarks

The machine learning models are evaluated automatically, selecting the candidate with the highest ROC-AUC.

| Model | Accuracy | Precision | Recall | F1-Score | ROC-AUC |
|---|---|---|---|---|---|
| **Logistic Regression** | 88.0% | 80.4% | 68.3% | 73.9% | 0.9252 |
| **Random Forest** | 91.5% | 85.1% | 79.2% | 82.0% | 0.9584 |
| **XGBoost (Best)** | **92.5%** | **87.2%** | **81.5%** | **84.3%** | **0.9620** |

*Note: Results may vary slightly depending on the generated seed.*

---

## 💻 Tech Stack

* **Language**: Python 3.8+
* **Database**: Supabase (Cloud PostgreSQL) or SQLite (Local fallback)
* **Libraries**: `scikit-learn`, `xgboost`, `pandas`, `numpy`, `plotly`, `supabase-py`
* **Dashboard**: Streamlit (with custom CSS injection)
