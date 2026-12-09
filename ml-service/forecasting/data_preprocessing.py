# Owner: Navjot
# Step 1.6 - Demand forecasting: load and clean the daily demand data.
#
# Input : a CSV with columns  date, option_id, count   (one row per day per meal option)
# Output: a clean table with one row per day per option, no gaps, plus simple
#         calendar features that the forecasting model (step 3.8) can use.
#
# Run it:   python data_preprocessing.py
# Needs:    pip install pandas

from pathlib import Path
import pandas as pd

SAMPLE_CSV = Path(__file__).with_name("sample_demand.csv")


def load_demand(path=SAMPLE_CSV):
    """Read the CSV and make sure the columns have the right types."""
    df = pd.read_csv(path)
    df["date"] = pd.to_datetime(df["date"], errors="coerce")
    df["count"] = pd.to_numeric(df["count"], errors="coerce")
    df = df.dropna(subset=["date", "option_id"])      # rows with no date/option are useless
    return df


def clean_demand(df):
    """
    - bad counts (negative or not a number) become 'missing'
    - duplicate rows for the same day+option are added together
    - every option gets one row for every day (missing days are filled)
    - missing counts are filled with that option's median for the same weekday
      (falls back to the option's overall median)
    """
    df = df.copy()
    df.loc[df["count"] < 0, "count"] = float("nan")

    df = df.groupby(["date", "option_id"], as_index=False)["count"].sum(min_count=1)

    all_days = pd.date_range(df["date"].min(), df["date"].max(), freq="D")
    options = df["option_id"].unique()
    full = pd.MultiIndex.from_product([all_days, options], names=["date", "option_id"])
    df = df.set_index(["date", "option_id"]).reindex(full).reset_index()

    df["weekday"] = df["date"].dt.dayofweek
    weekday_median = df.groupby(["option_id", "weekday"])["count"].transform("median")
    option_median = df.groupby("option_id")["count"].transform("median")
    df["count"] = df["count"].fillna(weekday_median).fillna(option_median).round().astype(int)
    return df


def add_features(df):
    """Simple features for the model: weekday, weekend flag, and last week's count."""
    df = df.sort_values(["option_id", "date"]).copy()
    df["weekday"] = df["date"].dt.dayofweek          # 0 = Monday
    df["is_weekend"] = (df["weekday"] >= 5).astype(int)
    df["count_last_week"] = df.groupby("option_id")["count"].shift(7)
    df["avg_last_7_days"] = (
        df.groupby("option_id")["count"].transform(lambda s: s.shift(1).rolling(7).mean())
    )
    return df.reset_index(drop=True)


def prepare(path=SAMPLE_CSV):
    """Full pipeline: load -> clean -> features."""
    return add_features(clean_demand(load_demand(path)))


if __name__ == "__main__":
    raw = load_demand()
    print(f"Raw rows: {len(raw)}")
    clean = prepare()
    print(f"Clean rows: {len(clean)}  (options: {clean['option_id'].nunique()}, "
          f"days: {clean['date'].nunique()})")
    print(clean.head(10).to_string(index=False))
