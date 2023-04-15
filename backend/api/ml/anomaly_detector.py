"""
anomaly_detector.py
────────────────────────────────────────────────────────────
ML-based anomaly detection for solar panel voltage data.
Uses Isolation Forest + Z-score ensemble approach.

Based on Kaggle: Solar Power Generation Data
(Plant_1_Generation_Data.csv / Plant_2_Generation_Data.csv)

How it works:
  1. Load CSV data → extract AC_POWER / DC_POWER per SOURCE_KEY
  2. Feature engineering: rolling mean, std, z-score vs fleet avg
  3. Isolation Forest flags statistical outliers (unsupervised)
  4. Z-score threshold provides a secondary rule-based filter
  5. Combined → label each panel/inverter as healthy/warning/anomaly
"""

import pandas as pd
import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
import json
import sys
import os


# ── Config ──────────────────────────────────────────────────
CONTAMINATION = 0.08     # Expected fraction of anomalies (~8%)
Z_WARN_THRESHOLD = 1.5   # Z-score for "warning"
Z_ANOM_THRESHOLD = 2.5   # Z-score for "anomaly"
RANDOM_STATE = 42


# ── Load Data ────────────────────────────────────────────────
def load_generation_data(csv_path: str) -> pd.DataFrame:
    """Load and parse Plant Generation CSV."""
    df = pd.read_csv(csv_path)
    df.columns = df.columns.str.upper().str.strip()

    # Parse datetime
    dt_col = next((c for c in df.columns if "DATE" in c or "TIME" in c), None)
    if dt_col:
        df[dt_col] = pd.to_datetime(df[dt_col], dayfirst=True, errors="coerce")
        df = df.rename(columns={dt_col: "TIMESTAMP"})

    # Normalise power column names
    if "DC_POWER" not in df.columns and "DAILY_YIELD" in df.columns:
        df["DC_POWER"] = df["DAILY_YIELD"]
    if "AC_POWER" not in df.columns and "TOTAL_YIELD" in df.columns:
        df["AC_POWER"] = df["TOTAL_YIELD"]

    df = df.dropna(subset=["SOURCE_KEY"]) if "SOURCE_KEY" in df.columns else df
    return df


# ── Feature Engineering ───────────────────────────────────────
def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    """Create per-inverter summary features."""
    power_col = "DC_POWER" if "DC_POWER" in df.columns else "AC_POWER"

    features = (
        df.groupby("SOURCE_KEY")[power_col]
        .agg(
            mean_power="mean",
            std_power="std",
            min_power="min",
            max_power="max",
            median_power="median",
        )
        .reset_index()
    )

    fleet_mean = features["mean_power"].mean()
    fleet_std = features["mean_power"].std()

    features["z_score"] = (features["mean_power"] - fleet_mean) / (fleet_std + 1e-9)
    features["cv"] = features["std_power"] / (features["mean_power"] + 1e-9)  # Coeff of variation
    features["power_ratio"] = features["mean_power"] / (fleet_mean + 1e-9)

    return features


# ── Isolation Forest ─────────────────────────────────────────
def run_isolation_forest(features: pd.DataFrame) -> pd.DataFrame:
    """Apply Isolation Forest and return scores."""
    feature_cols = ["mean_power", "std_power", "z_score", "cv", "power_ratio"]
    X = features[feature_cols].fillna(0)

    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    iso = IsolationForest(
        contamination=CONTAMINATION,
        n_estimators=200,
        random_state=RANDOM_STATE,
    )
    features = features.copy()
    features["if_label"] = iso.fit_predict(X_scaled)          # -1=anomaly, 1=normal
    features["anomaly_score"] = iso.decision_function(X_scaled)  # Lower = more anomalous

    return features


# ── Label Assignment ─────────────────────────────────────────
def assign_labels(features: pd.DataFrame) -> pd.DataFrame:
    """Combine Isolation Forest + Z-score → final status label."""
    def classify(row):
        # Isolation Forest says anomaly OR Z-score very low
        if row["if_label"] == -1 or abs(row["z_score"]) > Z_ANOM_THRESHOLD:
            return "anomaly"
        elif abs(row["z_score"]) > Z_WARN_THRESHOLD or row["power_ratio"] < 0.8:
            return "warning"
        return "healthy"

    features = features.copy()
    features["status"] = features.apply(classify, axis=1)
    return features


# ── Main API ─────────────────────────────────────────────────
def detect_anomalies(csv_path: str) -> dict:
    """
    Full pipeline: CSV → anomaly labels.
    Returns dict keyed by SOURCE_KEY with status + metrics.
    """
    if not os.path.exists(csv_path):
        raise FileNotFoundError(f"CSV not found: {csv_path}")

    df = load_generation_data(csv_path)
    features = engineer_features(df)
    features = run_isolation_forest(features)
    features = assign_labels(features)

    results = {}
    for _, row in features.iterrows():
        results[row["SOURCE_KEY"]] = {
            "status": row["status"],
            "mean_power_kw": round(row["mean_power"] / 1000, 3),
            "z_score": round(row["z_score"], 3),
            "anomaly_score": round(row["anomaly_score"], 4),
            "power_ratio": round(row["power_ratio"], 3),
        }

    summary = {
        "total": len(features),
        "healthy": int((features["status"] == "healthy").sum()),
        "warning": int((features["status"] == "warning").sum()),
        "anomaly": int((features["status"] == "anomaly").sum()),
    }

    return {"panels": results, "summary": summary}


# ── CLI Usage ────────────────────────────────────────────────
if __name__ == "__main__":
    path = sys.argv[1] if len(sys.argv) > 1 else "data/Plant_1_Generation_Data.csv"
    try:
        result = detect_anomalies(path)
        print(json.dumps(result, indent=2))
        print(f"\n✅ Analysed {result['summary']['total']} inverters")
        print(f"   Healthy  : {result['summary']['healthy']}")
        print(f"   Warning  : {result['summary']['warning']}")
        print(f"   Anomaly  : {result['summary']['anomaly']}")
    except Exception as e:
        print(f"Error: {e}", file=sys.stderr)
        sys.exit(1)
