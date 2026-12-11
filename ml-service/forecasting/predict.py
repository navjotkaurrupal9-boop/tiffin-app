"""
Owner: Navjot
Task: Meal demand forecasting: predict (baseline -> Prophet/ARIMA, evaluated with MAE)
Status: not started
"""
"""Task 3.8: forecast one menu date from a locally trained demand model."""

import argparse
import json
from datetime import date
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

MODEL_PATH = Path(__file__).with_name("demand_forecast.joblib")
BASELINE = "seasonal-naive-v1"
ARIMA_VERSION = "arima-100-weekend-v1"


def weekend(dates):
    """Calendar input available for both historical and future dates."""
    return np.asarray(dates.dayofweek >= 5, dtype=float).reshape(-1, 1)


def forecast_values(entry, last_date, steps):
    if entry["modelVersion"] == ARIMA_VERSION:
        future = pd.date_range(last_date + pd.Timedelta(days=1), periods=steps)
        values = entry["fit"].forecast(steps=steps, exog=weekend(future))
    else:
        values = np.resize(entry["lastWeek"], steps)
    return np.maximum(0, np.rint(values)).astype(int)


def load_model(path=MODEL_PATH):
    path = Path(path)
    if not path.is_file():
        raise FileNotFoundError(f"Model missing at {path}. Run train_model.py first.")
    return joblib.load(path)


def forecast_demand(menu_id, model=None):
    """Return JSON-ready forecast rows for a YYYY-MM-DD menu ID."""
    try:
        target = date.fromisoformat(menu_id)
    except (TypeError, ValueError):
        raise ValueError("Enter a menu date as YYYY-MM-DD.") from None

    if target.isoformat() != menu_id:
        raise ValueError("Enter a menu date as YYYY-MM-DD.")

    if model is None:
        model = load_model()
    if target <= date.fromisoformat(model["trainedThrough"]):
        raise ValueError(f"Choose a date after {model['trainedThrough']}.")

    rows = []
    for option_id, entry in model["options"].items():
        last_date = pd.Timestamp(entry["lastDate"])
        steps = (target - last_date.date()).days
        count = forecast_values(entry, last_date, steps)[-1]
        rows.append({
            "menuId": menu_id,
            "optionId": option_id,
            "predictedCount": int(count),
            "actualCount": None,
            "modelVersion": entry["modelVersion"],
        })
    return rows


def main():
    parser = argparse.ArgumentParser(
        description="Forecast DeliciousBite demand for a menu date."
    )
    parser.add_argument("menu_id", help="Future menu date (YYYY-MM-DD)")
    parser.add_argument("--model", type=Path, default=MODEL_PATH)
    args = parser.parse_args()

    try:
        rows = forecast_demand(args.menu_id, model=load_model(args.model))
    except (FileNotFoundError, ValueError) as error:
        parser.error(str(error))

    print(json.dumps(rows, indent=2))


if __name__ == "__main__":
    main()