-- SQL Schema for Customer Churn Prediction System
-- Suitable for execution in the Supabase SQL Editor

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Customers Table: Core customer demographic details
CREATE TABLE IF NOT EXISTS customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    gender VARCHAR(20),
    age INTEGER CHECK (age >= 18 AND age <= 120),
    geography VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Subscriptions Table: Plan details, contract info, and historical churn status
CREATE TABLE IF NOT EXISTS subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID REFERENCES customers(id) ON DELETE CASCADE NOT NULL,
    plan_name VARCHAR(50) NOT NULL, -- e.g., 'Basic', 'Standard', 'Premium'
    monthly_rate NUMERIC(10, 2) NOT NULL,
    tenure_months INTEGER CHECK (tenure_months >= 0) NOT NULL,
    contract_type VARCHAR(50) NOT NULL, -- e.g., 'Month-to-month', 'One year', 'Two year'
    paperless_billing BOOLEAN DEFAULT FALSE NOT NULL,
    payment_method VARCHAR(50) NOT NULL, -- e.g., 'Electronic check', 'Mailed check', 'Bank transfer', 'Credit card'
    has_churned BOOLEAN DEFAULT FALSE NOT NULL, -- Historical target variable
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Customer Activity Table: Usage metrics and interaction history
CREATE TABLE IF NOT EXISTS customer_activity (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID REFERENCES customers(id) ON DELETE CASCADE NOT NULL,
    activity_date DATE DEFAULT CURRENT_DATE NOT NULL,
    logins_last_30_days INTEGER CHECK (logins_last_30_days >= 0) NOT NULL,
    support_tickets_opened INTEGER CHECK (support_tickets_opened >= 0) NOT NULL,
    data_usage_gb NUMERIC(10, 2) CHECK (data_usage_gb >= 0.0) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Churn Predictions Table: Outputs from the machine learning model
CREATE TABLE IF NOT EXISTS churn_predictions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID REFERENCES customers(id) ON DELETE CASCADE NOT NULL,
    prediction_date TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    churn_probability NUMERIC(5, 4) CHECK (churn_probability >= 0.0 AND churn_probability <= 1.0) NOT NULL,
    predicted_label INTEGER CHECK (predicted_label IN (0, 1)) NOT NULL,
    risk_segment VARCHAR(20) CHECK (risk_segment IN ('Low', 'Medium', 'High')) NOT NULL,
    model_version VARCHAR(50) NOT NULL,
    key_churn_drivers JSONB, -- Stores explainable ML outputs (e.g. {"high_tickets": true, "low_tenure": true})
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Indexes for performance optimization
CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email);
CREATE INDEX IF NOT EXISTS idx_subscriptions_customer_id ON subscriptions(customer_id);
CREATE INDEX IF NOT EXISTS idx_customer_activity_customer_id ON customer_activity(customer_id);
CREATE INDEX IF NOT EXISTS idx_churn_predictions_customer_id ON churn_predictions(customer_id);
CREATE INDEX IF NOT EXISTS idx_churn_predictions_date ON churn_predictions(prediction_date);
CREATE INDEX IF NOT EXISTS idx_subscriptions_has_churned ON subscriptions(has_churned);
