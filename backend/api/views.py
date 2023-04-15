"""
views.py - Django REST API with multi-plant support
"""

import os
import json
import random
import math
from datetime import datetime, timedelta

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

import sys
sys.path.insert(0, os.path.dirname(__file__))
from ml.anomaly_detector import detect_anomalies

DATA_DIR = os.path.join(os.path.dirname(__file__), "..", "data")

PLANTS = {
    "1": {
        "id": "1",
        "name": "Pune Solar Farm — Unit 3",
        "location": "Maharashtra, India",
        "csv": os.path.join(DATA_DIR, "Plant_1_Generation_Data.csv"),
    },
    "2": {
        "id": "2",
        "name": "Nashik Solar Farm — Unit 7",
        "location": "Maharashtra, India",
        "csv": os.path.join(DATA_DIR, "Plant_2_Generation_Data.csv"),
    },
}

# In-memory cache per plant
_cache = {}  # { plant_id: { panels, time } }
CACHE_TTL = 60


def _get_panels(plant_id="1"):
    global _cache
    now = datetime.now()

    if plant_id in _cache:
        cached = _cache[plant_id]
        if (now - cached["time"]).seconds < CACHE_TTL:
            return cached["panels"]

    plant = PLANTS.get(plant_id, PLANTS["1"])
    csv_path = plant["csv"]

    if os.path.exists(csv_path):
        result = detect_anomalies(csv_path)
        panels = []
        for i, (key, data) in enumerate(result["panels"].items()):
            panels.append({
                "id": i + 1,
                "source_key": key,
                "plant_id": plant_id,
                "status": data["status"],
                "voltage": _simulate_voltage(data["status"]),
                "power_kw": data["mean_power_kw"],
                "z_score": data["z_score"],
                "anomaly_score": data["anomaly_score"],
                "power_ratio": data["power_ratio"],
            })
    else:
        panels = _generate_mock_panels(22, plant_id)

    _cache[plant_id] = {"panels": panels, "time": now}
    return panels


def _simulate_voltage(status):
    if status == "anomaly":
        return round(random.uniform(300, 345), 1)
    elif status == "warning":
        return round(random.uniform(350, 372), 1)
    return round(random.gauss(390, 10), 1)


def _generate_mock_panels(count, plant_id="1"):
    panels = []
    for i in range(count):
        rand = random.random()
        status = "anomaly" if rand < 0.05 else "warning" if rand < 0.15 else "healthy"
        panels.append({
            "id": i + 1,
            "source_key": f"P{plant_id}_PANEL_{str(i+1).zfill(3)}",
            "plant_id": plant_id,
            "status": status,
            "voltage": _simulate_voltage(status),
            "power_kw": round(random.uniform(0.08, 0.45), 3),
            "z_score": round(random.gauss(0, 1), 3),
            "anomaly_score": round(random.uniform(-0.2, 0.2), 4),
            "power_ratio": round(random.uniform(0.5 if status == "anomaly" else 0.8, 1.1), 3),
        })
    return panels


def _generate_time_series(panel_id, status, hours=24):
    points = []
    base = 320 if status == "anomaly" else 365 if status == "warning" else 390
    for i in range(hours * 2):
        hour = (i * 30) // 60
        minute = (i * 30) % 60
        solar_factor = max(0, math.sin(((hour - 6) / 12) * math.pi))
        noise = random.gauss(0, 5 if status == "anomaly" else 2)
        voltage = base * solar_factor + noise if solar_factor > 0 else 0
        points.append({
            "time": f"{hour:02d}:{minute:02d}",
            "voltage": round(max(0, voltage), 2),
        })
    return points


def _get_recommendation(panel):
    if panel["status"] == "anomaly":
        return "URGENT: Schedule physical inspection within 24h. Possible cell failure or wiring fault."
    elif panel["status"] == "warning":
        return "MONITOR: Schedule inspection within 7 days. Check for soiling, shading, or connector degradation."
    return "No action required. Panel operating within normal parameters."


# ── Views ──────────────────────────────────────────────────────

@require_http_methods(["GET"])
def get_plants(request):
    """GET /api/plants/ — list all available plants"""
    return JsonResponse({
        "plants": [
            {
                "id": p["id"],
                "name": p["name"],
                "location": p["location"],
                "has_data": os.path.exists(p["csv"]),
            }
            for p in PLANTS.values()
        ]
    })


@require_http_methods(["GET"])
def get_panels(request):
    """GET /api/panels/?plant=1 — panels for a plant"""
    plant_id = request.GET.get("plant", "1")
    panels = _get_panels(plant_id)

    status_filter = request.GET.get("status")
    if status_filter:
        panels = [p for p in panels if p["status"] == status_filter]

    return JsonResponse({
        "count": len(panels),
        "panels": panels,
        "plant": PLANTS.get(plant_id, PLANTS["1"]),
        "last_updated": datetime.now().isoformat(),
    })


@require_http_methods(["GET"])
def get_panel_detail(request, panel_id):
    """GET /api/panels/<id>/?plant=1"""
    plant_id = request.GET.get("plant", "1")
    panels = _get_panels(plant_id)
    panel = next((p for p in panels if p["id"] == int(panel_id)), None)

    if not panel:
        return JsonResponse({"error": "Panel not found"}, status=404)

    return JsonResponse({
        **panel,
        "time_series": _generate_time_series(panel_id, panel["status"]),
        "maintenance_recommendation": _get_recommendation(panel),
    })


@require_http_methods(["GET"])
def get_summary(request):
    """GET /api/summary/?plant=1"""
    plant_id = request.GET.get("plant", "1")
    panels = _get_panels(plant_id)
    statuses = [p["status"] for p in panels]
    plant = PLANTS.get(plant_id, PLANTS["1"])

    return JsonResponse({
        "plant": plant,
        "total_panels": len(panels),
        "healthy": statuses.count("healthy"),
        "warning": statuses.count("warning"),
        "anomaly": statuses.count("anomaly"),
        "efficiency_pct": round(statuses.count("healthy") / len(panels) * 100, 1) if panels else 0,
        "total_power_kw": round(sum(p["power_kw"] for p in panels), 2),
        "avg_voltage": round(sum(p["voltage"] for p in panels) / len(panels), 1) if panels else 0,
        "timestamp": datetime.now().isoformat(),
    })


@csrf_exempt
@require_http_methods(["POST"])
def run_analysis(request):
    """POST /api/analyze/ — re-run ML"""
    global _cache
    plant_id = request.POST.get("plant", "1")
    if plant_id in _cache:
        del _cache[plant_id]

    plant = PLANTS.get(plant_id, PLANTS["1"])
    if not os.path.exists(plant["csv"]):
        return JsonResponse({"error": f"CSV not found for Plant {plant_id}"}, status=400)

    try:
        result = detect_anomalies(plant["csv"])
        return JsonResponse({
            "status": "success",
            "summary": result["summary"],
            "message": f"Analysed {result['summary']['total']} panels",
        })
    except Exception as e:
        return JsonResponse({"error": str(e)}, status=500)