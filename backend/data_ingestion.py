import random
import uuid
from datetime import datetime, timedelta
import pandas as pd
import numpy as np
import database

random.seed(42)
np.random.seed(42)

FIRST_NAMES = ["Aarav", "Vihaan", "Aditya", "Sai", "Arjun", "Vivaan", "Krishna", "Rohan", "Kabir", "Ishaan", 
               "Amit", "Rahul", "Karan", "Deepak", "Vikram", "Rajesh", "Sanjay", "Vijay", "Anil", "Sunil",
               "Diya", "Aanya", "Ananya", "Saanvi", "Aadhya", "Prisha", "Riya", "Anika", "Ira", "Sara",
               "Priya", "Sneha", "Sunita", "Pooja", "Neha", "Kiran", "Shalini", "Meera", "Swati", "Divya"]

LAST_NAMES = ["Sharma", "Verma", "Gupta", "Patel", "Mehra", "Joshi", "Singhal", "Kumar", "Singh", "Reddy", 
              "Nair", "Iyer", "Rao", "Choudhury", "Das", "Banerjee", "Chatterjee", "Mishra", "Pandey", "Yadav", 
              "Bose", "Pillai", "Deshmukh", "Kulkarni", "Patil", "Shah", "Modi", "Prasad", "Naidu", "Jha"]

GEOGRAPHIES = ["Maharashtra", "Karnataka", "Tamil Nadu", "Delhi", "Uttar Pradesh", "Gujarat", "Telangana", "Kerala", "West Bengal", "Rajasthan"]
GENDERS = ["Male", "Female"]
PLANS = ["Basic", "Standard", "Premium"]
CONTRACT_TYPES = ["Month-to-month", "One year", "Two year"]
PAYMENT_METHODS = ["Electronic check", "Mailed check", "Bank transfer", "Credit card"]

def generate_synthetic_data(num_customers=500):
    customers = []
    subscriptions = []
    activities = []
    
    current_time = datetime.utcnow()
    
    print(f"Generating data for synthetic Indian customers (95 per state)...")
    
    for geography in GEOGRAPHIES:
        # We define three groups per geography:
        # Group 1: 15 High-Risk Active Accounts (has_churned = False, high risk features)
        # Group 2: 20 Low-Risk Active Accounts (has_churned = False, low risk features)
        # Group 3: 60 Historically Churned (has_churned = True, high risk features)
        
        # High-risk active (15 per state)
        for _ in range(15):
            customer_id = str(uuid.uuid4())
            gender = random.choice(GENDERS)
            first_name = random.choice(FIRST_NAMES)
            last_name = random.choice(LAST_NAMES)
            email = f"{first_name.lower()}.{last_name.lower()}.{random.randint(100, 999)}@example.com"
            age = random.randint(18, 75)
            
            customers.append({
                "id": customer_id,
                "first_name": first_name,
                "last_name": last_name,
                "email": email,
                "gender": gender,
                "age": age,
                "geography": geography,
                "created_at": (current_time - timedelta(days=random.randint(30, 200))).isoformat()
            })
            
            plan_name = random.choice(PLANS)
            if plan_name == "Basic":
                monthly_rate = round(random.uniform(199.00, 399.00), 2)
            elif plan_name == "Standard":
                monthly_rate = round(random.uniform(499.00, 799.00), 2)
            else:
                monthly_rate = round(random.uniform(999.00, 1599.00), 2)
                
            contract_type = "Month-to-month"
            tenure_months = random.randint(1, 5)
            paperless_billing = True
            payment_method = "Electronic check"
            
            logins = random.randint(1, 4)
            if plan_name == "Premium":
                data_usage_gb = round(random.uniform(150.0, 500.0), 2)
            elif plan_name == "Standard":
                data_usage_gb = round(random.uniform(50.0, 200.0), 2)
            else:
                data_usage_gb = round(random.uniform(5.0, 80.0), 2)
                
            support_tickets = random.randint(5, 8)
            
            subscriptions.append({
                "id": str(uuid.uuid4()),
                "customer_id": customer_id,
                "plan_name": plan_name,
                "monthly_rate": monthly_rate,
                "tenure_months": tenure_months,
                "contract_type": contract_type,
                "paperless_billing": paperless_billing,
                "payment_method": payment_method,
                "has_churned": False,
                "created_at": (current_time - timedelta(days=tenure_months * 30)).isoformat()
            })
            
            activities.append({
                "id": str(uuid.uuid4()),
                "customer_id": customer_id,
                "activity_date": (current_time - timedelta(days=random.randint(1, 15))).strftime("%Y-%m-%d"),
                "logins_last_30_days": logins,
                "support_tickets_opened": support_tickets,
                "data_usage_gb": data_usage_gb,
                "created_at": current_time.isoformat()
            })

        # Low-risk active (20 per state)
        for _ in range(20):
            customer_id = str(uuid.uuid4())
            gender = random.choice(GENDERS)
            first_name = random.choice(FIRST_NAMES)
            last_name = random.choice(LAST_NAMES)
            email = f"{first_name.lower()}.{last_name.lower()}.{random.randint(100, 999)}@example.com"
            age = random.randint(18, 75)
            
            customers.append({
                "id": customer_id,
                "first_name": first_name,
                "last_name": last_name,
                "email": email,
                "gender": gender,
                "age": age,
                "geography": geography,
                "created_at": (current_time - timedelta(days=random.randint(400, 1000))).isoformat()
            })
            
            plan_name = random.choice(PLANS)
            if plan_name == "Basic":
                monthly_rate = round(random.uniform(199.00, 399.00), 2)
            elif plan_name == "Standard":
                monthly_rate = round(random.uniform(499.00, 799.00), 2)
            else:
                monthly_rate = round(random.uniform(999.00, 1599.00), 2)
                
            contract_type = random.choice(["One year", "Two year"])
            tenure_months = random.randint(12, 72)
            paperless_billing = random.choice([True, False])
            payment_method = random.choice(["Credit card", "Bank transfer", "Mailed check"])
            
            logins = random.randint(15, 30)
            if plan_name == "Premium":
                data_usage_gb = round(random.uniform(150.0, 500.0), 2)
            elif plan_name == "Standard":
                data_usage_gb = round(random.uniform(50.0, 200.0), 2)
            else:
                data_usage_gb = round(random.uniform(5.0, 80.0), 2)
                
            support_tickets = random.randint(0, 1)
            
            subscriptions.append({
                "id": str(uuid.uuid4()),
                "customer_id": customer_id,
                "plan_name": plan_name,
                "monthly_rate": monthly_rate,
                "tenure_months": tenure_months,
                "contract_type": contract_type,
                "paperless_billing": paperless_billing,
                "payment_method": payment_method,
                "has_churned": False,
                "created_at": (current_time - timedelta(days=tenure_months * 30)).isoformat()
            })
            
            activities.append({
                "id": str(uuid.uuid4()),
                "customer_id": customer_id,
                "activity_date": (current_time - timedelta(days=random.randint(1, 15))).strftime("%Y-%m-%d"),
                "logins_last_30_days": logins,
                "support_tickets_opened": support_tickets,
                "data_usage_gb": data_usage_gb,
                "created_at": current_time.isoformat()
            })

        # Historically churned (60 per state)
        for _ in range(60):
            customer_id = str(uuid.uuid4())
            gender = random.choice(GENDERS)
            first_name = random.choice(FIRST_NAMES)
            last_name = random.choice(LAST_NAMES)
            email = f"{first_name.lower()}.{last_name.lower()}.{random.randint(100, 999)}@example.com"
            age = random.randint(18, 75)
            
            customers.append({
                "id": customer_id,
                "first_name": first_name,
                "last_name": last_name,
                "email": email,
                "gender": gender,
                "age": age,
                "geography": geography,
                "created_at": (current_time - timedelta(days=random.randint(30, 200))).isoformat()
            })
            
            plan_name = random.choice(PLANS)
            if plan_name == "Basic":
                monthly_rate = round(random.uniform(199.00, 399.00), 2)
            elif plan_name == "Standard":
                monthly_rate = round(random.uniform(499.00, 799.00), 2)
            else:
                monthly_rate = round(random.uniform(999.00, 1599.00), 2)
                
            contract_type = "Month-to-month"
            tenure_months = random.randint(1, 5)
            paperless_billing = True
            payment_method = "Electronic check"
            
            logins = random.randint(1, 4)
            if plan_name == "Premium":
                data_usage_gb = round(random.uniform(150.0, 500.0), 2)
            elif plan_name == "Standard":
                data_usage_gb = round(random.uniform(50.0, 200.0), 2)
            else:
                data_usage_gb = round(random.uniform(5.0, 80.0), 2)
                
            support_tickets = random.randint(5, 8)
            
            subscriptions.append({
                "id": str(uuid.uuid4()),
                "customer_id": customer_id,
                "plan_name": plan_name,
                "monthly_rate": monthly_rate,
                "tenure_months": tenure_months,
                "contract_type": contract_type,
                "paperless_billing": paperless_billing,
                "payment_method": payment_method,
                "has_churned": True,
                "created_at": (current_time - timedelta(days=tenure_months * 30)).isoformat()
            })
            
            activities.append({
                "id": str(uuid.uuid4()),
                "customer_id": customer_id,
                "activity_date": (current_time - timedelta(days=random.randint(1, 15))).strftime("%Y-%m-%d"),
                "logins_last_30_days": logins,
                "support_tickets_opened": support_tickets,
                "data_usage_gb": data_usage_gb,
                "created_at": current_time.isoformat()
            })
            
    return customers, subscriptions, activities

def run_ingestion():
    mode = "SQLite (Local)" if database.is_local_mode() else "Supabase (Cloud)"
    print(f"--- Customer Churn Ingestion Pipeline ---")
    print(f"Target Database: {mode}")
    
    customers, subscriptions, activities = generate_synthetic_data(1000)
    
    print("Clearing existing table records...")
    database.clear_table("churn_predictions")
    database.clear_table("customer_activity")
    database.clear_table("subscriptions")
    database.clear_table("customers")
    
    print("Ingesting customers...")
    database.insert_data("customers", customers)
    
    print("Ingesting subscriptions...")
    database.insert_data("subscriptions", subscriptions)
    
    print("Ingesting customer activities...")
    database.insert_data("customer_activity", activities)
    
    print("Data ingestion complete!")
    print(f"Successfully uploaded:")
    print(f" - {len(customers)} customers")
    print(f" - {len(subscriptions)} subscriptions")
    print(f" - {len(activities)} activity records")

if __name__ == "__main__":
    run_ingestion()
