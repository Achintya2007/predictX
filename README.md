# PredictX — AI-Powered Predictive Maintenance Platform

PredictX is a modern, frontend-only industrial machine monitoring and predictive maintenance web application built with React, Vite, Tailwind CSS, and Recharts. It allows plant engineers and data analysts to monitor equipment health, analyze multi-sensor telemetry, upload CSV sensor datasets, run transparent rule-driven failure risk demonstrations, manage maintenance records locally, and export CSV reports.

> **Demonstration Disclaimer:** PredictX runs a client-side, rule-driven heuristic engine (`src/utils/predictionLogic.ts`) over simulated industrial datasets for portfolio and architectural demonstration. It does **not** claim to run a trained machine learning model, and intentionally omits fabricated ML accuracy/precision/recall/F1 metrics. The prediction layer is isolated so a real Python Scikit-learn (Random Forest) or XGBoost REST API can be connected later without redesigning the frontend.

---

## Technology Stack

- **Framework:** React 19 + Vite
- **Language:** TypeScript / JavaScript (ES Modules)
- **Styling:** Tailwind CSS v4 (Dark Navy, Charcoal Slate, and Light Industrial themes)
- **Data Visualization:** Recharts
- **Routing:** React Router DOM
- **Icons:** Lucide React
- **Persistence:** Browser `localStorage` (zero backend, zero external database)

---

## Key Features

1. **Dashboard**
   - Fleet-wide KPI cards: Total Monitored Machines, Healthy Machines, Requiring Attention, High-Risk Machines, and Overall Fleet Health %.
   - 14-day Machine Failure Prediction Trends chart and Health Distribution bar chart.
   - Priority Equipment Watchlist and Recent Maintenance Alerts with one-click navigation and CSV export.

2. **Machine Monitoring**
   - Live searchable and filterable machine registry (filter by machine type and health status).
   - Displays Machine ID, Name, Type, Operating Temperature, Air & Process Temperatures, Rotational Speed (RPM), Torque (Nm), Tool Wear (min), and Health Status.
   - Interactive individual machine inspection panel with 30-day Recharts telemetry curves.

3. **Predictive Maintenance (Manual & CSV Batch Upload)**
   - **Manual Evaluation:** Load readings from any monitored machine or enter custom sensor parameters (`Air_temperature`, `Process_temperature`, `Rotational_speed`, `Torque`, `Tool_wear`, `Type`) with quick Low/Medium/High risk presets.
   - **CSV Batch Upload:** Strict column and row-level validation for `Machine_ID, Type, Air_temperature, Process_temperature, Rotational_speed, Torque, Tool_wear` (supporting both °C and Kelvin temperatures), built-in Sample CSV download, batch evaluation, and downloadable CSV prediction reports.
   - Displays Failure Probability, Low/Medium/High Risk Classification, Primary Failure Mode, Parameter Contribution Breakdown, and Actionable Maintenance Recommendations.

4. **Health Analytics**
   - Interactive Recharts views: Temperature Monitoring, RPM Trends, Torque & Tool Wear Analysis, Failure Risk Distribution by Equipment Class, Machine Health Comparison, and Historical Sensor Readings table.
   - Filter by specific machine or Fleet Average and switch between 7-day, 14-day, and 30-day windows.

5. **Alerts & Notifications**
   - Filterable Critical, Warning, and Normal sensor alerts with timestamps, abnormal readings, recommended actions, LocalStorage acknowledgement persistence, and CSV export.

6. **Maintenance History**
   - Full Create, Read, Update, and Delete (CRUD) workflow for service logs stored in `localStorage`, including cost summaries, maintenance type filters, and CSV export.

7. **Model Information**
   - Transparent breakdown of rule thresholds, physical formulas, feature weight distribution chart, risk tiers, and the planned Random Forest / XGBoost ML integration architecture (with zero fake accuracy scores).

8. **Settings**
   - Live theme switcher (Dark Navy, Charcoal Slate, Light Industrial), temperature unit selector (°C / K), default analytics timeframe, compact table density toggle, notification preferences, and demo data reset.

---

## Project Structure

```text
src/
├── components/
│   ├── Charts/
│   │   ├── FailureTrendChart.tsx
│   │   ├── HealthDistributionChart.tsx
│   │   └── MachineSensorChart.tsx
│   ├── AlertCard.tsx
│   ├── Header.tsx
│   ├── MachineTable.tsx
│   ├── Sidebar.tsx
│   └── StatCard.tsx
├── context/
│   └── AppContext.tsx
├── data/
│   ├── alerts.ts
│   ├── machines.ts
│   └── maintenance.ts
├── pages/
│   ├── Alerts.tsx
│   ├── Analytics.tsx
│   ├── Dashboard.tsx
│   ├── Machines.tsx
│   ├── Maintenance.tsx
│   ├── ModelInfo.tsx
│   ├── Prediction.tsx
│   └── Settings.tsx
├── utils/
│   ├── csvUtils.ts
│   ├── exportUtils.ts
│   └── predictionLogic.ts
├── App.tsx
├── index.css
└── main.tsx
```

---

## Installation & Running Locally

### Prerequisites
- Node.js 18+ and npm

### Steps

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev

# 3. Build for production
npm run build
```

Open `http://localhost:3000` in your browser to explore PredictX.

---

## Screenshots

Add screenshots of your local deployment in a `docs/screenshots/` directory and reference them here for your portfolio:

- `docs/screenshots/dashboard.png` — Fleet overview KPIs, 14-day risk trends, and health distribution
- `docs/screenshots/machine-monitoring.png` — Searchable machine registry and 30-day telemetry inspection
- `docs/screenshots/predictive-maintenance.png` — Manual rule-based risk evaluation and CSV batch upload
- `docs/screenshots/health-analytics.png` — Multi-sensor Recharts visualizations and machine comparison

---

## Future Scope — Real Machine Learning Integration

PredictX is architected so a real machine learning backend can be integrated without redesigning any UI components:

1. **Model Training (Python):** Train and cross-validate **Random Forest** and **XGBoost** classifiers (e.g., on the AI4I 2020 Predictive Maintenance dataset or real plant PLC historians) with SMOTE/class-weighting for rare failure classes and SHAP values for per-instance explainability.
2. **REST API Layer:** Expose `/api/predict` (single machine) and `/api/predict-batch` (CSV/JSON array) via FastAPI or Flask returning `failureProbability`, `riskLevel`, `primaryFailureMode`, and SHAP feature contributions.
3. **Drop-In Frontend Swap:** Replace the heuristic evaluation inside `src/utils/predictionLogic.ts` with `fetch()` calls to the ML API while preserving the `SensorInput` and `PredictionResult` TypeScript interfaces.
4. **Live Model Telemetry:** Populate the evaluation metrics panel on the **Model Information** page with real validation Accuracy, Precision, Recall, F1-Score, and ROC-AUC from the trained model artifact.
