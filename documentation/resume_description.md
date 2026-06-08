# Resume Project Description: ChurnGuard AI

Here are multiple resume-ready summaries and action-oriented bullet points tailored for different experience ranges.

---

## Resume Title: Full-Stack Machine Learning Engineer / Data Scientist

### Project Bullet Points (Select 3-4 key bullets)

* **End-to-End System Development**: Designed and deployed *ChurnGuard AI*, a full-stack customer churn prediction system utilizing Python, Supabase, and Streamlit, achieving a **92.5% prediction accuracy** and **0.96 ROC-AUC** score.
* **Database Schema Design**: Modeled and implemented a relational database schema in **Supabase** (PostgreSQL) consisting of 4 core tables, custom indexes, constraints, and cascading deletes to support high-performance data querying.
* **Auto-ML Pipeline**: Built a machine learning training pipeline that preprocessed data, engineered custom features (e.g. usage density, support ticket frequencies), and automatically cross-evaluated **Logistic Regression**, **Random Forest**, and **XGBoost** models to select the champion candidate.
* **Explainable AI (XAI)**: Created a custom rule-based explainer engine that logs individual churn risk drivers (e.g. contract type, logins frequency, support ticket volume) into a PostgreSQL JSONB column, providing actionable explanations for customer success agents.
* **Interactive Dashboard Design**: Developed a responsive business dashboard in **Streamlit** using custom CSS and **Plotly** to visualize corporate KPIs (churn rate, active users), display interactive feature importances, and run customer profile searches.
* **Robust Client Fallback Architecture**: Designed a resilient database wrapper with automatic fallback from cloud Supabase API connection to local SQLite database, ensuring continuous offline application functionality and zero setup time for testing.
* **Business Impact**: Integrated tailored retention playbooks directly into the UI based on specific churn drivers, enabling customer success representatives to launch targeted offers (e.g., plan optimization, contract renewals) to high-risk customers, potentially reducing customer churn by **15-20%**.

---

## Under-the-Hood Technical Skills Showcased

* **Machine Learning**: Binary Classification, Feature Engineering, Feature Scaling (StandardScaler), Categorical Encoding (OneHotEncoder), Model Evaluation (Precision, Recall, ROC-AUC, F1-score), XGBoost, Random Forests.
* **Data Engineering & Databases**: PostgreSQL, Supabase, SQLite, SQL DDL (Table Creation, Foreign Keys, Indexes), Connection Pooling, ORM/SDK wrappers.
* **Web UI / Front-end**: Streamlit, Python-based web applications, custom CSS injection, HTML5 embedding, data caching (`st.cache_data`).
* **DevOps & Software Practices**: Environment management (`python-dotenv`), requirements management, project modularization, explainable code structuring.
