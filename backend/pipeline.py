import os
import json
import pickle
import uuid
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from xgboost import XGBClassifier
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, roc_auc_score
import database

# Output folder for saving model and training artifacts
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
ARTIFACTS_DIR = os.path.join(CURRENT_DIR, "model_artifacts")
os.makedirs(ARTIFACTS_DIR, exist_ok=True)

def fetch_and_prepare_data():
    print("Fetching data from the database...")
    df_cust = database.fetch_table("customers")
    df_sub = database.fetch_table("subscriptions")
    df_act = database.fetch_table("customer_activity")
    
    if df_cust.empty or df_sub.empty or df_act.empty:
        raise ValueError("Database tables are empty. Please run data_ingestion.py first.")
        
    print(f"Data retrieved: {len(df_cust)} customers, {len(df_sub)} subscriptions, {len(df_act)} activity records.")
    
    df = pd.merge(df_cust, df_sub, left_on="id", right_on="customer_id", suffixes=('', '_sub'))
    df = pd.merge(df, df_act, on="customer_id", suffixes=('', '_act'))
    
    df["has_churned"] = df["has_churned"].astype(int)
    return df

def engineer_features(df):
    print("Performing feature engineering...")
    df_feat = df.copy()
    
    df_feat["age"] = df_feat["age"].fillna(df_feat["age"].median())
    df_feat["monthly_rate"] = df_feat["monthly_rate"].fillna(df_feat["monthly_rate"].mean())
    df_feat["tenure_months"] = df_feat["tenure_months"].fillna(df_feat["tenure_months"].median())
    df_feat["logins_last_30_days"] = df_feat["logins_last_30_days"].fillna(df_feat["logins_last_30_days"].median())
    df_feat["support_tickets_opened"] = df_feat["support_tickets_opened"].fillna(0)
    df_feat["data_usage_gb"] = df_feat["data_usage_gb"].fillna(df_feat["data_usage_gb"].median())
    
    df_feat["usage_per_month"] = df_feat["data_usage_gb"] / df_feat["tenure_months"].replace(0, 1)
    df_feat["support_ticket_frequency"] = df_feat["support_tickets_opened"] / df_feat["tenure_months"].replace(0, 1)
    df_feat["logins_per_ticket"] = df_feat["logins_last_30_days"] / (df_feat["support_tickets_opened"] + 1)
    df_feat["monthly_rate_per_gb"] = df_feat["monthly_rate"] / (df_feat["data_usage_gb"] + 1)
    
    return df_feat

def get_churn_drivers(row):
    drivers = []
    if row["support_tickets_opened"] >= 4:
        drivers.append(f"High Support Tickets ({int(row['support_tickets_opened'])} opened)")
    if row["contract_type"] == "Month-to-month":
        drivers.append("Month-to-Month Contract")
    if row["tenure_months"] <= 6:
        drivers.append(f"Low Tenure ({int(row['tenure_months'])} months)")
    if row["logins_last_30_days"] <= 5:
        drivers.append(f"Low Engagement ({int(row['logins_last_30_days'])} logins in 30 days)")
    if row["monthly_rate"] >= 80:
        drivers.append(f"High Subscription Rate (${row['monthly_rate']:.2f}/mo)")
        
    if not drivers:
        drivers.append("Normal usage patterns")
        
    return drivers

def train_and_evaluate():
    df = fetch_and_prepare_data()
    df_feat = engineer_features(df)
    
    num_features = [
        "age", "monthly_rate", "tenure_months", "logins_last_30_days", 
        "support_tickets_opened", "data_usage_gb", "usage_per_month", 
        "support_ticket_frequency", "logins_per_ticket", "monthly_rate_per_gb"
    ]
    cat_features = [
        "gender", "geography", "plan_name", "contract_type", "payment_method", "paperless_billing"
    ]
    
    X = df_feat[num_features + cat_features]
    y = df_feat["has_churned"]
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    
    preprocessor = ColumnTransformer(
        transformers=[
            ("num", StandardScaler(), num_features),
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), cat_features)
        ]
    )
    
    models = {
        "Logistic Regression": LogisticRegression(max_iter=1000, random_state=42),
        "Random Forest": RandomForestClassifier(n_estimators=100, max_depth=10, random_state=42),
        "XGBoost": XGBClassifier(n_estimators=100, max_depth=5, learning_rate=0.1, eval_metric="logloss", random_state=42)
    }
    
    metrics_summary = {}
    trained_pipelines = {}
    
    print("\n--- Training and Evaluating Models ---")
    for name, model in models.items():
        pipeline = Pipeline(steps=[
            ("preprocessor", preprocessor),
            ("classifier", model)
        ])
        
        pipeline.fit(X_train, y_train)
        trained_pipelines[name] = pipeline
        
        y_pred = pipeline.predict(X_test)
        y_prob = pipeline.predict_proba(X_test)[:, 1]
        
        acc = accuracy_score(y_test, y_pred)
        prec = precision_score(y_test, y_pred)
        rec = recall_score(y_test, y_pred)
        f1 = f1_score(y_test, y_pred)
        auc = roc_auc_score(y_test, y_prob)
        
        metrics_summary[name] = {
            "Accuracy": float(acc),
            "Precision": float(prec),
            "Recall": float(rec),
            "F1-Score": float(f1),
            "ROC-AUC": float(auc)
        }
        
    best_model_name = max(metrics_summary, key=lambda k: metrics_summary[k]["ROC-AUC"])
    best_pipeline = trained_pipelines[best_model_name]
    
    print(f"Best model selected: {best_model_name}")
    
    with open(f"{ARTIFACTS_DIR}/best_model.pkl", "wb") as f:
        pickle.dump(best_pipeline, f)
        
    with open(f"{ARTIFACTS_DIR}/metrics.json", "w") as f:
        json.dump(metrics_summary, f, indent=4)
        
    feature_importance = {}
    classifier = best_pipeline.named_steps["classifier"]
    
    cat_encoder = best_pipeline.named_steps["preprocessor"].named_transformers_["cat"]
    cat_features_encoded = list(cat_encoder.get_feature_names_out(cat_features))
    all_feature_names = num_features + cat_features_encoded
    
    if hasattr(classifier, "feature_importances_"):
        importances = classifier.feature_importances_
        feature_importance = dict(zip(all_feature_names, [float(x) for x in importances]))
    else:
        if hasattr(classifier, "coef_"):
            coefs = np.abs(classifier.coef_[0])
            importances = coefs / np.sum(coefs)
            feature_importance = dict(zip(all_feature_names, [float(x) for x in importances]))
            
    sorted_importance = dict(sorted(feature_importance.items(), key=lambda item: item[1], reverse=True))
    with open(f"{ARTIFACTS_DIR}/feature_importance.json", "w") as f:
        json.dump(sorted_importance, f, indent=4)
        
    settings = {
        "best_model": best_model_name,
        "num_features": num_features,
        "cat_features": cat_features,
        "all_features": all_feature_names
    }
    with open(f"{ARTIFACTS_DIR}/settings.json", "w") as f:
        json.dump(settings, f, indent=4)
        
    print("Model artifacts saved successfully!")
    
    score_active_customers(best_pipeline, best_model_name, df_feat)

def score_active_customers(pipeline, model_name, df_feat):
    print("\n--- Generating Predictions for Active Customers ---")
    active_mask = df_feat["has_churned"] == 0
    df_active = df_feat[active_mask].copy()
    
    if df_active.empty:
        print("No active customers to score.")
        return
        
    num_features = [
        "age", "monthly_rate", "tenure_months", "logins_last_30_days", 
        "support_tickets_opened", "data_usage_gb", "usage_per_month", 
        "support_ticket_frequency", "logins_per_ticket", "monthly_rate_per_gb"
    ]
    cat_features = [
        "gender", "geography", "plan_name", "contract_type", "payment_method", "paperless_billing"
    ]
    
    X_active = df_active[num_features + cat_features]
    probabilities = pipeline.predict_proba(X_active)[:, 1]
    
    predictions = []
    # Clean datetime format suitable for both PostgreSQL/SQLite
    current_time = pd.Timestamp.now('UTC').isoformat()
    
    for idx, (_, row) in enumerate(df_active.iterrows()):
        prob = float(probabilities[idx])
        label = int(prob >= 0.5)
        
        if prob >= 0.7:
            risk_segment = "High"
        elif prob >= 0.3:
            risk_segment = "Medium"
        else:
            risk_segment = "Low"
            
        drivers = get_churn_drivers(row)
        
        predictions.append({
            "id": str(uuid.uuid4()),
            "customer_id": row["customer_id"],
            "prediction_date": current_time,
            "churn_probability": prob,
            "predicted_label": label,
            "risk_segment": risk_segment,
            "model_version": f"{model_name.replace(' ', '_').lower()}_v1.0",
            "key_churn_drivers": drivers
        })
        
    print(f"Uploading {len(predictions)} predictions to `churn_predictions` table...")
    database.clear_table("churn_predictions")
    database.insert_data("churn_predictions", predictions)
    print("Predictions upload complete!")

if __name__ == "__main__":
    train_and_evaluate()
