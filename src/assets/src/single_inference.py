import base64
import json
import sys
from pathlib import Path

import joblib
import numpy as np

sys.stdout.reconfigure(encoding="utf-8", errors="ignore")
sys.stderr.reconfigure(encoding="utf-8", errors="ignore")

BASE_DIR = Path(__file__).parent
MODEL_PATH = BASE_DIR / "LightGBM.pkl"
SCALER_PATH = BASE_DIR / "standard_scaler.pkl"
FEATURE_ORDER = [
    "Aspect", "Curvature", "Fault distance", "Glacier area ratio",
    "Gully gradient", "NDVI", "Precipitation", "Relief amplitude",
    "Slope", "Soil thickness", "SPI", "Stream Distance",
    "Surface roughness", "Temperature", "TWI",
]
LABEL_SETS = {
    1: ["低"],
    2: ["低", "高"],
    3: ["低", "中", "高"],
    4: ["低", "中", "高", "极高"],
    5: ["极低", "低", "中等", "高", "极高"],
}


def main():
    raw_payload = sys.argv[1]
    if raw_payload.startswith('base64:'):
        raw_payload = base64.b64decode(raw_payload[7:]).decode('utf-8')
    payload = json.loads(raw_payload)
    features = payload.get("features") or {}
    values = [float(features.get(name, 0)) for name in FEATURE_ORDER]
    model = joblib.load(MODEL_PATH)
    scaler = joblib.load(SCALER_PATH)
    scaled = scaler.transform(np.asarray([values], dtype=float))
    probability = float(model.predict_proba(scaled)[0, 1])
    breaks = payload.get("breaks") or []
    level = ""
    if len(breaks) < 2:
        breaks = [0.0, 0.15, 0.365, 0.575, 0.77, 1.0]
    if len(breaks) >= 2:
        inner = [float(v) for v in breaks[1:-1]]
        labels = LABEL_SETS.get(len(breaks) - 1, LABEL_SETS[5])
        index = int(np.digitize([probability], inner, right=False)[0])
        level = labels[min(max(index, 0), len(labels) - 1)]
    print("SINGLE_RESULT_JSON=" + json.dumps({
        "status": "ok",
        "probability": probability,
        "level": level,
        "features": dict(zip(FEATURE_ORDER, values)),
    }, ensure_ascii=False))


if __name__ == "__main__":
    main()