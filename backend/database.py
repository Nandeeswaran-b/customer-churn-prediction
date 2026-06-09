import os
import sqlite3
import pandas as pd
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# We look for env variables in backend environment
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")
USE_LOCAL_SQLITE = os.getenv("USE_LOCAL_SQLITE", "false").lower() == "true"

# Define local database file path
SQLITE_DB_PATH = "customer_churn.db"

_supabase_client = None

def is_local_mode() -> bool:
    if os.getenv("USE_LOCAL_SQLITE", "false").lower() == "true":
        return True
    if not SUPABASE_URL or not SUPABASE_KEY or "your-project-id" in SUPABASE_URL:
        return True
    return False

def get_supabase_client():
    global _supabase_client
    if is_local_mode():
        return None
    
    if _supabase_client is None:
        try:
            from supabase import create_client
            _supabase_client = create_client(SUPABASE_URL, SUPABASE_KEY)
        except Exception as e:
            print(f"Error initializing Supabase client: {e}")
            print("Falling back to local SQLite mode.")
            os.environ["USE_LOCAL_SQLITE"] = "true"
            return None
    return _supabase_client

def init_sqlite_db():
    if not is_local_mode():
        return

    conn = sqlite3.connect(SQLITE_DB_PATH)
    cursor = conn.cursor()

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS customers (
        id TEXT PRIMARY KEY,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        gender TEXT,
        age INTEGER,
        geography TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
    )
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS subscriptions (
        id TEXT PRIMARY KEY,
        customer_id TEXT NOT NULL,
        plan_name TEXT NOT NULL,
        monthly_rate REAL NOT NULL,
        tenure_months INTEGER NOT NULL,
        contract_type TEXT NOT NULL,
        paperless_billing INTEGER DEFAULT 0 NOT NULL,
        payment_method TEXT NOT NULL,
        has_churned INTEGER DEFAULT 0 NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    )
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS customer_activity (
        id TEXT PRIMARY KEY,
        customer_id TEXT NOT NULL,
        activity_date TEXT NOT NULL,
        logins_last_30_days INTEGER NOT NULL,
        support_tickets_opened INTEGER NOT NULL,
        data_usage_gb REAL NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    )
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS churn_predictions (
        id TEXT PRIMARY KEY,
        customer_id TEXT NOT NULL,
        prediction_date TEXT NOT NULL,
        churn_probability REAL NOT NULL,
        predicted_label INTEGER NOT NULL,
        risk_segment TEXT NOT NULL,
        model_version TEXT NOT NULL,
        key_churn_drivers TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    )
    """)

    conn.commit()
    conn.close()

def fetch_table(table_name: str) -> pd.DataFrame:
    if is_local_mode():
        init_sqlite_db()
        conn = sqlite3.connect(SQLITE_DB_PATH)
        df = pd.read_sql_query(f"SELECT * FROM {table_name}", conn)
        conn.close()
        
        if table_name == "subscriptions":
            if "paperless_billing" in df.columns:
                df["paperless_billing"] = df["paperless_billing"].astype(bool)
            if "has_churned" in df.columns:
                df["has_churned"] = df["has_churned"].astype(bool)
        return df
    
    client = get_supabase_client()
    if client is None:
        return fetch_table(table_name)

    offset = 0
    limit = 1000
    all_rows = []
    
    while True:
        try:
            response = client.table(table_name).select("*").range(offset, offset + limit - 1).execute()
            data = response.data
            if not data:
                break
            all_rows.extend(data)
            if len(data) < limit:
                break
            offset += limit
        except Exception as e:
            print(f"Error fetching from Supabase table {table_name}: {e}")
            print("Falling back to local SQLite.")
            os.environ["USE_LOCAL_SQLITE"] = "true"
            return fetch_table(table_name)
            
    return pd.DataFrame(all_rows)

def insert_data(table_name: str, records: list[dict]):
    if not records:
        return

    if is_local_mode():
        init_sqlite_db()
        df = pd.DataFrame(records)
        
        if table_name == "subscriptions":
            if "paperless_billing" in df.columns:
                df["paperless_billing"] = df["paperless_billing"].astype(int)
            if "has_churned" in df.columns:
                df["has_churned"] = df["has_churned"].astype(int)
        
        if table_name == "churn_predictions" and "key_churn_drivers" in df.columns:
            import json
            df["key_churn_drivers"] = df["key_churn_drivers"].apply(
                lambda x: json.dumps(x) if isinstance(x, (dict, list)) else x
            )
            
        conn = sqlite3.connect(SQLITE_DB_PATH)
        df.to_sql(table_name, conn, if_exists="append", index=False)
        conn.close()
        return

    client = get_supabase_client()
    if client is None:
        insert_data(table_name, records)
        return
        
    try:
        client.table(table_name).insert(records).execute()
    except Exception as e:
        print(f"Error inserting into Supabase table {table_name}: {e}")
        print("Falling back to SQLite insert.")
        os.environ["USE_LOCAL_SQLITE"] = "true"
        insert_data(table_name, records)

def clear_table(table_name: str):
    if is_local_mode():
        init_sqlite_db()
        conn = sqlite3.connect(SQLITE_DB_PATH)
        cursor = conn.cursor()
        cursor.execute(f"DELETE FROM {table_name}")
        conn.commit()
        conn.close()
        return

    client = get_supabase_client()
    if client is None:
        clear_table(table_name)
        return
        
    try:
        client.table(table_name).delete().gt("created_at", "1970-01-01T00:00:00Z").execute()
    except Exception as e:
        print(f"Error clearing Supabase table {table_name}: {e}")
        print("Falling back to SQLite clear.")
        os.environ["USE_LOCAL_SQLITE"] = "true"
        clear_table(table_name)
