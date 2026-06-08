import os
import json
import pickle
import uuid
import pandas as pd
import numpy as np
import io
from datetime import datetime
from fastapi import FastAPI, BackgroundTasks, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import database
import data_ingestion
import pipeline

app = FastAPI(
    title="ChurnGuard AI API",
    description="Render-ready machine learning API for ChurnGuard AI. Integrates with Supabase.",
    version="1.0.0"
)

# Enable CORS so the Vercel frontend can call these endpoints from any domain
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global status tracking for background jobs
job_status = {
    "ingestion": "idle",
    "training": "idle"
}

# Request schema for real-time predictions
class CustomerFeatures(BaseModel):
    age: int
    gender: str
    geography: str
    plan_name: str
    monthly_rate: float
    tenure_months: int
    contract_type: str
    paperless_billing: bool
    payment_method: str
    logins_last_30_days: int
    support_tickets_opened: int
    data_usage_gb: float

def run_ingestion_task():
    global job_status
    job_status["ingestion"] = "running"
    try:
        data_ingestion.run_ingestion()
        job_status["ingestion"] = "success"
    except Exception as e:
        print(f"Ingestion job failed: {e}")
        job_status["ingestion"] = f"error: {str(e)}"

def run_training_task():
    global job_status
    job_status["training"] = "running"
    try:
        pipeline.train_and_evaluate()
        job_status["training"] = "success"
    except Exception as e:
        print(f"Training job failed: {e}")
        job_status["training"] = f"error: {str(e)}"

@app.get("/")
def home():
    """
    API Healthcheck and connection status.
    """
    mode = "SQLite (Local Fallback)" if database.is_local_mode() else "Supabase (Cloud)"
    model_loaded = os.path.exists(os.path.join(pipeline.ARTIFACTS_DIR, "best_model.pkl"))
    return {
        "status": "online",
        "service": "ChurnGuard AI Backend",
        "database_mode": mode,
        "model_trained": model_loaded,
        "jobs": job_status
    }

@app.post("/ingest")
def trigger_ingestion(background_tasks: BackgroundTasks):
    """
    Triggers database cleaning and mock data ingestion as a background job.
    """
    if job_status["ingestion"] == "running":
        return {"status": "already_running", "message": "An ingestion task is currently active."}
        
    background_tasks.add_task(run_ingestion_task)
    return {"status": "started", "message": "Ingestion job launched in background."}

@app.post("/train")
def trigger_training(background_tasks: BackgroundTasks):
    """
    Triggers model training, artifact generation, and active customer scoring.
    """
    if job_status["training"] == "running":
        return {"status": "already_running", "message": "A training task is currently active."}
        
    background_tasks.add_task(run_training_task)
    return {"status": "started", "message": "Model training task launched in background."}

@app.get("/metrics")
def get_model_metrics():
    """
    Returns metrics and feature importances for the best ML model.
    """
    metrics_path = os.path.join(pipeline.ARTIFACTS_DIR, "metrics.json")
    fi_path = os.path.join(pipeline.ARTIFACTS_DIR, "feature_importance.json")
    settings_path = os.path.join(pipeline.ARTIFACTS_DIR, "settings.json")
    
    if not (os.path.exists(metrics_path) and os.path.exists(fi_path)):
        raise HTTPException(status_code=404, detail="Model metrics have not been generated. Please trigger /train first.")
        
    with open(metrics_path, "r") as f:
        metrics = json.load(f)
    with open(fi_path, "r") as f:
        fi = json.load(f)
    with open(settings_path, "r") as f:
        settings = json.load(f)
        
    return {
        "best_model": settings.get("best_model", "XGBoost"),
        "metrics": metrics,
        "feature_importance": fi
    }

@app.post("/predict")
def predict_churn(customer: CustomerFeatures):
    """
    Takes customer details and returns live churn prediction probability, risk class, and drivers.
    """
    model_path = os.path.join(pipeline.ARTIFACTS_DIR, "best_model.pkl")
    if not os.path.exists(model_path):
        raise HTTPException(status_code=404, detail="Prediction model is not trained. Please run /train first.")
        
    # Load model pipeline
    with open(model_path, "rb") as f:
        ml_pipeline = pickle.load(f)
        
    # Convert input to DataFrame
    customer_dict = customer.model_dump()
    df_row = pd.DataFrame([customer_dict])
    
    # Feature engineering for this single customer
    df_row["usage_per_month"] = df_row["data_usage_gb"] / df_row["tenure_months"].replace(0, 1)
    df_row["support_ticket_frequency"] = df_row["support_tickets_opened"] / df_row["tenure_months"].replace(0, 1)
    df_row["logins_per_ticket"] = df_row["logins_last_30_days"] / (df_row["support_tickets_opened"] + 1)
    df_row["monthly_rate_per_gb"] = df_row["monthly_rate"] / (df_row["data_usage_gb"] + 1)
    
    # Run prediction
    try:
        prob = float(ml_pipeline.predict_proba(df_row)[0, 1])
        label = int(prob >= 0.5)
        
        # Risk segment
        if prob >= 0.7:
            risk_segment = "High"
        elif prob >= 0.3:
            risk_segment = "Medium"
        else:
            risk_segment = "Low"
            
        # Get explainable drivers
        drivers = pipeline.get_churn_drivers(df_row.iloc[0])
        
        return {
            "churn_probability": prob,
            "predicted_label": label,
            "risk_segment": risk_segment,
            "key_churn_drivers": drivers
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")

@app.get("/data/{table_name}")
def get_table_data(table_name: str):
    """
    Utility endpoint allowing the frontend to read database table contents in local fallback mode.
    """
    valid_tables = ["customers", "subscriptions", "customer_activity", "churn_predictions"]
    if table_name not in valid_tables:
        raise HTTPException(status_code=400, detail="Invalid table name.")
    
    try:
        df = database.fetch_table(table_name)
        # Parse key_churn_drivers JSON string back into a dict for the predictions table in SQLite
        if table_name == "churn_predictions" and not df.empty and database.is_local_mode():
            df["key_churn_drivers"] = df["key_churn_drivers"].apply(
                lambda x: json.loads(x) if isinstance(x, str) else x
            )
        return df.to_dict(orient="records")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error reading table {table_name}: {str(e)}")

class NewCustomerRequest(BaseModel):
    first_name: str
    last_name: str
    email: str
    gender: str
    age: int
    geography: str
    plan_name: str
    monthly_rate: float
    tenure_months: int
    contract_type: str
    paperless_billing: bool
    payment_method: str
    logins_last_30_days: int
    support_tickets_opened: int
    data_usage_gb: float

@app.post("/add_customer")
def add_single_customer(customer: NewCustomerRequest):
    """
    Saves a single customer record across demographics, subscriptions, and activities,
    and runs a real-time churn scoring event.
    """
    customer_id = str(uuid.uuid4())
    current_time = pd.Timestamp.now('UTC').isoformat()

    try:
        # 1. Ingest customers table
        database.insert_data("customers", [{
            "id": customer_id,
            "first_name": customer.first_name,
            "last_name": customer.last_name,
            "email": customer.email,
            "gender": customer.gender,
            "age": customer.age,
            "geography": customer.geography,
            "created_at": current_time
        }])

        # 2. Ingest subscriptions table
        database.insert_data("subscriptions", [{
            "id": str(uuid.uuid4()),
            "customer_id": customer_id,
            "plan_name": customer.plan_name,
            "monthly_rate": customer.monthly_rate,
            "tenure_months": customer.tenure_months,
            "contract_type": customer.contract_type,
            "paperless_billing": customer.paperless_billing,
            "payment_method": customer.payment_method,
            "has_churned": False,
            "created_at": current_time
        }])

        # 3. Ingest activity table
        database.insert_data("customer_activity", [{
            "id": str(uuid.uuid4()),
            "customer_id": customer_id,
            "activity_date": datetime.now().strftime("%Y-%m-%d"),
            "logins_last_30_days": customer.logins_last_30_days,
            "support_tickets_opened": customer.support_tickets_opened,
            "data_usage_gb": customer.data_usage_gb,
            "created_at": current_time
        }])

        # 4. Predict churn risk and save prediction record
        model_path = os.path.join(pipeline.ARTIFACTS_DIR, "best_model.pkl")
        prob = 0.0
        risk_segment = "Low"
        drivers = ["No model trained"]
        
        if os.path.exists(model_path):
            with open(model_path, "rb") as f:
                ml_pipeline = pickle.load(f)
            
            df_row = pd.DataFrame([{
                "age": customer.age,
                "gender": customer.gender,
                "geography": customer.geography,
                "plan_name": customer.plan_name,
                "monthly_rate": customer.monthly_rate,
                "tenure_months": customer.tenure_months,
                "contract_type": customer.contract_type,
                "paperless_billing": customer.paperless_billing,
                "payment_method": customer.payment_method,
                "logins_last_30_days": customer.logins_last_30_days,
                "support_tickets_opened": customer.support_tickets_opened,
                "data_usage_gb": customer.data_usage_gb
            }])
            df_row["usage_per_month"] = df_row["data_usage_gb"] / df_row["tenure_months"].replace(0, 1)
            df_row["support_ticket_frequency"] = df_row["support_tickets_opened"] / df_row["tenure_months"].replace(0, 1)
            df_row["logins_per_ticket"] = df_row["logins_last_30_days"] / (df_row["support_tickets_opened"] + 1)
            df_row["monthly_rate_per_gb"] = df_row["monthly_rate"] / (df_row["data_usage_gb"] + 1)
            
            prob = float(ml_pipeline.predict_proba(df_row)[0, 1])
            label = int(prob >= 0.5)
            risk_segment = "High" if prob >= 0.7 else "Medium" if prob >= 0.3 else "Low"
            drivers = pipeline.get_churn_drivers(df_row.iloc[0])
            
            database.insert_data("churn_predictions", [{
                "id": str(uuid.uuid4()),
                "customer_id": customer_id,
                "prediction_date": current_time,
                "churn_probability": prob,
                "predicted_label": label,
                "risk_segment": risk_segment,
                "model_version": "manual_v1.0",
                "key_churn_drivers": drivers
            }])

        return {
            "status": "success",
            "message": "Customer record created and churn risk predicted.",
            "customer_id": customer_id,
            "churn_probability": prob,
            "risk_segment": risk_segment
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database insertion failed: {str(e)}")

@app.post("/upload")
async def upload_csv(file: UploadFile = File(...)):
    """
    Parses an uploaded CSV file containing customer details,
    inserts them into Supabase, and performs batch churn prediction.
    """
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are supported.")
    
    try:
        contents = await file.read()
        df = pd.read_csv(io.BytesIO(contents))
        
        # Verify columns
        required = [
            "first_name", "last_name", "email", "gender", "age", "geography",
            "plan_name", "monthly_rate", "tenure_months", "contract_type",
            "paperless_billing", "payment_method", "logins_last_30_days",
            "support_tickets_opened", "data_usage_gb"
        ]
        missing = [col for col in required if col not in df.columns]
        if missing:
            raise HTTPException(status_code=400, detail=f"Missing columns: {', '.join(missing)}")
            
        customers_list = []
        subs_list = []
        acts_list = []
        preds_list = []
        
        ml_pipeline = None
        model_path = os.path.join(pipeline.ARTIFACTS_DIR, "best_model.pkl")
        if os.path.exists(model_path):
            with open(model_path, "rb") as f:
                ml_pipeline = pickle.load(f)
                
        current_time = pd.Timestamp.now('UTC').isoformat()
        
        for _, row in df.iterrows():
            cust_id = str(uuid.uuid4())
            
            customers_list.append({
                "id": cust_id,
                "first_name": str(row["first_name"]),
                "last_name": str(row["last_name"]),
                "email": str(row["email"]),
                "gender": str(row["gender"]),
                "age": int(row["age"]),
                "geography": str(row["geography"]),
                "created_at": current_time
            })
            
            pb = bool(row["paperless_billing"])
            hc = bool(row.get("has_churned", False))
            
            subs_list.append({
                "id": str(uuid.uuid4()),
                "customer_id": cust_id,
                "plan_name": str(row["plan_name"]),
                "monthly_rate": float(row["monthly_rate"]),
                "tenure_months": int(row["tenure_months"]),
                "contract_type": str(row["contract_type"]),
                "paperless_billing": pb,
                "payment_method": str(row["payment_method"]),
                "has_churned": hc,
                "created_at": current_time
            })
            
            acts_list.append({
                "id": str(uuid.uuid4()),
                "customer_id": cust_id,
                "activity_date": datetime.now().strftime("%Y-%m-%d"),
                "logins_last_30_days": int(row["logins_last_30_days"]),
                "support_tickets_opened": int(row["support_tickets_opened"]),
                "data_usage_gb": float(row["data_usage_gb"]),
                "created_at": current_time
            })
            
            if not hc and ml_pipeline:
                df_single = pd.DataFrame([{
                    "age": int(row["age"]),
                    "gender": str(row["gender"]),
                    "geography": str(row["geography"]),
                    "plan_name": str(row["plan_name"]),
                    "monthly_rate": float(row["monthly_rate"]),
                    "tenure_months": int(row["tenure_months"]),
                    "contract_type": str(row["contract_type"]),
                    "paperless_billing": pb,
                    "payment_method": str(row["payment_method"]),
                    "logins_last_30_days": int(row["logins_last_30_days"]),
                    "support_tickets_opened": int(row["support_tickets_opened"]),
                    "data_usage_gb": float(row["data_usage_gb"])
                }])
                df_single["usage_per_month"] = df_single["data_usage_gb"] / df_single["tenure_months"].replace(0, 1)
                df_single["support_ticket_frequency"] = df_single["support_tickets_opened"] / df_single["tenure_months"].replace(0, 1)
                df_single["logins_per_ticket"] = df_single["logins_last_30_days"] / (df_single["support_tickets_opened"] + 1)
                df_single["monthly_rate_per_gb"] = df_single["monthly_rate"] / (df_single["data_usage_gb"] + 1)
                
                prob = float(ml_pipeline.predict_proba(df_single)[0, 1])
                label = int(prob >= 0.5)
                risk_segment = "High" if prob >= 0.7 else "Medium" if prob >= 0.3 else "Low"
                drivers = pipeline.get_churn_drivers(df_single.iloc[0])
                
                preds_list.append({
                    "id": str(uuid.uuid4()),
                    "customer_id": cust_id,
                    "prediction_date": current_time,
                    "churn_probability": prob,
                    "predicted_label": label,
                    "risk_segment": risk_segment,
                    "model_version": "csv_upload_v1.0",
                    "key_churn_drivers": drivers
                })
                
        database.insert_data("customers", customers_list)
        database.insert_data("subscriptions", subs_list)
        database.insert_data("customer_activity", acts_list)
        if preds_list:
            database.insert_data("churn_predictions", preds_list)
            
        return {
            "status": "success",
            "message": f"Successfully parsed and ingested {len(customers_list)} customers from CSV.",
            "scored_count": len(preds_list)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"CSV processing error: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    # Render binds to PORT env variable, default to 8000 for local runs
    port = int(os.getenv("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
