"""
Owner: Navjot
Task: Meal demand forecasting: train_model (baseline -> Prophet/ARIMA, evaluated with MAE)
Status: not started
"""
"""Task 3.8: compare seasonal naive and ARIMA demand forecasts by MAE."""

import argparse
import warnings
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from statsmodels.tools.sm_exceptions import ConvergenceWarning
from statsmodels.tsa.arima.model import ARIMA

if __package__:
    from .data_preprocessing import SAMPLE_CSV, clean_demand, load_demand
    from .predict import ARIMA_VERSION, BASELINE, MODEL_PATH, forecast_values, weekend
else:
    from data_preprocessing import SAMPLE_CSV, clean_demand, load_demand
    from predict import ARIMA_VERSION, BASELINE, MODEL_PATH, forecast_values, weekend

HOLDOUT_DAYS = 7


def make_baseline(series):
    return {
        "modelVersion": BASELINE,
        "lastDate": series.index[-1].date().isoformat(),
        "lastWeek": series.iloc[-7:].to_numpy(),
    }


def fit_arima(series):
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("ignore", ConvergenceWarning)
            fit = ARIMA(
                series.to_numpy(),
                order=(1, 0, 0),
                exog=weekend(series.index),
            ).fit()
    except (ValueError, np.linalg.LinAlgError):
        return None

    if not fit.mle_retvals.get("converged", False):
        return None

    return {
        "modelVersion": ARIMA_VERSION,
        "lastDate": series.index[-1].date().isoformat(),
        "fit": fit,
    }


def score(entry, last_date, actual):
    steps = (actual.index[-1] - last_date).days
    dates = pd.date_range(last_date + pd.Timedelta(days=1), periods=steps)
    predicted = pd.Series(forecast_values(entry, last_date, steps), index=dates)
    return float((predicted.loc[actual.index] - actual).abs().mean())


def train_model(data_path=SAMPLE_CSV, model_path=MODEL_PATH):
    data = load_demand(data_path)
    data = data[np.isfinite(data["count"]) & (data["count"] >= 0)].copy()
    if data.empty:
        raise ValueError("The CSV has no valid demand counts.")

    data["date"] = data["date"].dt.normalize()
    last_date = data["date"].max()
    holdout_start = last_date - pd.Timedelta(days=HOLDOUT_DAYS - 1)
    artifact = {"trainedThrough": last_date.date().isoformat(), "options": {}}

    print(f"Holdout: {holdout_start.date()} to {last_date.date()} (observed counts only)")

    for option_id, rows in data.groupby("option_id"):
        history = rows[rows["date"] < holdout_start]
        actual = rows[rows["date"] >= holdout_start].groupby("date")["count"].sum()

        if history["date"].nunique() < 14 or actual.empty:
            raise ValueError(
                f"{option_id}: need 14 observed training days and a holdout observation."
            )

        # Clean only history before evaluation to avoid leaking held-out counts.
        series = clean_demand(history).set_index("date")["count"]
        baseline_mae = score(make_baseline(series), series.index[-1], actual)
        arima = fit_arima(series)
        arima_mae = score(arima, series.index[-1], actual) if arima else None

        full_series = clean_demand(rows).set_index("date")["count"]
        chosen = make_baseline(full_series)
        if arima_mae is not None and arima_mae < baseline_mae:
            chosen = fit_arima(full_series) or chosen

        artifact["options"][str(option_id)] = chosen
        arima_label = f"{arima_mae:.2f}" if arima_mae is not None else "unavailable"
        print(
            f"{option_id}: baseline MAE {baseline_mae:.2f} | "
            f"ARIMA MAE {arima_label} | selected {chosen['modelVersion']}"
        )

    model_path = Path(model_path)
    model_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(artifact, model_path)
    print(f"Saved forecast model to {model_path}")
    return model_path


def main():
    parser = argparse.ArgumentParser(description="Train the DeliciousBite demand forecast.")
    parser.add_argument("--data", type=Path, default=SAMPLE_CSV)
    parser.add_argument("--model", type=Path, default=MODEL_PATH)
    args = parser.parse_args()

    try:
        train_model(args.data, args.model)
    except (FileNotFoundError, ValueError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()