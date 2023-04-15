# ☀️ Solaris AI - Solar Panel Monitoring System

> AI-enabled full-stack dashboard to monitor solar panel arrays across multiple plants, detect anomalies using ML, and visualise real-time voltage data.

![Stack](https://img.shields.io/badge/Frontend-React_+_Vite-61DAFB?style=flat-square&logo=react)
![Stack](https://img.shields.io/badge/Backend-Django_4.2-092E20?style=flat-square&logo=django)
![Stack](https://img.shields.io/badge/ML-scikit--learn-F7931E?style=flat-square&logo=scikitlearn)
![Stack](https://img.shields.io/badge/Data-Kaggle_Solar_Dataset-20BEFF?style=flat-square&logo=kaggle)

---

## 📸 Features

- **Live Panel Heatmap** - All inverter units displayed in a grid, colour-coded by health status (Normal / Warning / Anomaly), updating every 3 seconds
- **ML Anomaly Detection** - Isolation Forest + Z-score ensemble running on real Kaggle solar plant data
- **Voltage Time Series** - 24-hour area chart per panel with threshold reference lines
- **Maintenance Recommendations** - Click any panel to get a prioritised action checklist specific to the detected fault
- **Multi-Plant Switching** - Toggle between Plant 1 (Pune) and Plant 2 (Nashik) from the header; each loads its own CSV and runs independent ML analysis
- **Anomaly Alert Feed** - Live sidebar listing all flagged panels with fault descriptions

---

## 🗂️ Project Structure

```
solar-monitor/
├── frontend/                          # React + Vite
│   └── src/
│       ├── components/
│       │   ├── Dashboard.jsx          # Main layout + plant switcher
│       │   ├── PanelGrid.jsx          # Inverter unit heatmap
│       │   ├── VoltageChart.jsx       # Recharts 24h area chart
│       │   ├── AnomalyAlert.jsx       # Alert sidebar feed
│       │   ├── StatsBar.jsx           # Fleet KPI bar
│       │   └── PanelModal.jsx         # Panel detail + action popup
│       └── utils/
│           └── mockData.js            # Fallback mock data generator
│
└── backend/                           # Django REST API
    ├── api/
    │   ├── views.py                   # REST endpoints (multi-plant)
    │   ├── urls.py                    # URL routing
    │   └── ml/
    │       └── anomaly_detector.py    # Core ML pipeline
    ├── data/                          # ← Place Kaggle CSVs here
    │   ├── Plant_1_Generation_Data.csv
    │   ├── Plant_1_Weather_Sensor_Data.csv
    │   ├── Plant_2_Generation_Data.csv
    │   └── Plant_2_Weather_Sensor_Data.csv
    ├── manage.py
    └── requirements.txt
```

---

## 📦 Dataset

Download from Kaggle:
**👉 https://www.kaggle.com/datasets/anikannal/solar-power-generation-data**

This dataset contains 34 days of generation and weather sensor readings from two solar power plants in India (relevant to the Pune/Nashik farm context).

Place all 4 downloaded CSV files into `backend/data/`.

| File | Contents | Inverters |
|------|----------|-----------|
| `Plant_1_Generation_Data.csv` | DC/AC power output - Plant 1 | 22 |
| `Plant_2_Generation_Data.csv` | DC/AC power output - Plant 2 | 22 |
| `Plant_1_Weather_Sensor_Data.csv` | Irradiance, temperature, humidity | n/a |
| `Plant_2_Weather_Sensor_Data.csv` | Irradiance, temperature, humidity | n/a |

> **Note:** The weather sensor files are not used by the ML pipeline currently but are available for future correlation features.

---

## 🚀 Setup & Run

### Prerequisites
- Python 3.9+
- Node.js 18+

### 1. Backend (Django + ML)

```bash
cd backend

# Create and activate virtual environment
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Apply migrations (one-time)
python manage.py migrate

# Start Django server
python manage.py runserver
# → http://localhost:8000
```

### 2. Frontend (React + Vite)

```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
# → http://localhost:3000
```

Open **http://localhost:3000** in your browser.

> Vite is pre-configured to proxy all `/api/` requests to Django on port 8000 - no CORS setup needed.

---

## 🌐 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/plants/` | List all available plants |
| `GET` | `/api/panels/?plant=1` | All panels for a plant with anomaly status |
| `GET` | `/api/panels/<id>/?plant=1` | Single panel detail + 24h time series |
| `GET` | `/api/summary/?plant=1` | Fleet-wide stats (efficiency, total output) |
| `POST` | `/api/analyze/` | Bust cache and re-run ML analysis |

**Example response - `/api/panels/?plant=1`:**
```json
{
  "count": 22,
  "panels": [
    {
      "id": 1,
      "source_key": "1BY6WEcLGh8j5v7",
      "plant_id": "1",
      "status": "anomaly",
      "voltage": 312.4,
      "power_kw": 0.087,
      "z_score": -2.81,
      "anomaly_score": -0.142,
      "power_ratio": 0.61
    }
  ]
}
```

---

## 🤖 ML Pipeline - How It Works

**File:** `backend/api/ml/anomaly_detector.py`

### Algorithm: Isolation Forest + Z-Score Ensemble

```
CSV (Plant Generation Data)
        │
        ▼
  Feature Engineering
  ┌─────────────────────────────────┐
  │  mean_power   - avg output/inverter  │
  │  std_power    - output stability     │
  │  z_score      - deviation vs fleet   │
  │  cv           - coefficient of variation │
  │  power_ratio  - ratio to fleet mean  │
  └─────────────────────────────────┘
        │
        ▼
  Isolation Forest (unsupervised)
  • contamination = 8%
  • n_estimators  = 200
  • Outputs anomaly_score per inverter
        │
        ▼
  Z-Score Threshold (rule-based layer)
  • |z| > 2.5  →  anomaly
  • |z| > 1.5  →  warning
  • otherwise  →  healthy
        │
        ▼
  Final Label: healthy / warning / anomaly
```

### Why Isolation Forest?

Solar panel failure data is highly imbalanced - typically ~5% anomalies. Supervised models would require labelled historical failure data which is rarely available in practice. Isolation Forest is unsupervised: it learns the "normal" output distribution and flags deviations without needing failure labels. Anomalous inverters get isolated in fewer random partitions.

### Run ML Standalone (CLI)

```bash
cd backend
python api/ml/anomaly_detector.py data/Plant_1_Generation_Data.csv
```

Output:
```
✅ Analysed 22 inverters
   Healthy  : 18
   Warning  : 2
   Anomaly  : 2
```

---

## 🖱️ Usage Guide

| Action | Result |
|--------|--------|
| Click any panel in the grid | Opens detail modal with fault diagnosis + action checklist |
| Click an alert in the sidebar | Opens the same modal for that panel |
| Click the location badge (header) | Opens plant switcher dropdown |
| Switch plant | Dashboard reloads with new plant's CSV data |
| Press `Escape` / click outside modal | Dismisses the modal |

---

## 🔧 Configuration

### Adding a New Plant

In `backend/api/views.py`, add an entry to the `PLANTS` dict:

```python
PLANTS = {
    "1": {
        "id": "1",
        "name": "Pune Solar Farm - Unit 3",
        "location": "Maharashtra, India",
        "csv": os.path.join(DATA_DIR, "Plant_1_Generation_Data.csv"),
    },
    "3": {  # New plant
        "id": "3",
        "name": "Your Farm Name",
        "location": "Your Location",
        "csv": os.path.join(DATA_DIR, "Your_Data.csv"),
    },
}
```

Then add the corresponding entry in `frontend/src/components/Dashboard.jsx` under the `PLANTS` constant.

### Tuning the ML Sensitivity

In `backend/api/ml/anomaly_detector.py`:

```python
CONTAMINATION = 0.08      # Expected fraction of anomalies (increase = more anomalies flagged)
Z_WARN_THRESHOLD = 1.5    # Z-score to trigger "warning"
Z_ANOM_THRESHOLD = 2.5    # Z-score to trigger "anomaly"
```

---

## 📋 Requirements

### Backend (`requirements.txt`)
```
django==4.2.9
scikit-learn==1.4.0
pandas==2.1.4
numpy==1.26.3
```

### Frontend (`package.json`)
```
react ^18.2.0
recharts ^2.10.0
vite ^5.0.0
```