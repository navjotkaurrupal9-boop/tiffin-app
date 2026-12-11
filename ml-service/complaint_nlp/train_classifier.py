"""
Owner: Gurleen
Task: Complaint triage + sentiment: train_classifier (category + urgency score)
Status: not started
"""

"""Task 3.7: train, evaluate, and save the DeliciousBite complaint classifier."""

import argparse
from collections import Counter
from pathlib import Path

import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

if __package__:
    from .predict import MODEL_PATH, predict_complaint
    from .preprocess_text import SAMPLE_CSV, load_complaints, tokenize
else:
    from predict import MODEL_PATH, predict_complaint
    from preprocess_text import SAMPLE_CSV, load_complaints, tokenize

CATEGORIES = ("wrong_item", "late_delivery", "quality", "other")
DEMO_SIZE = 10


def make_model():
    return Pipeline([
        ("tfidf", TfidfVectorizer(token_pattern=r"\S+")),
        ("classifier", LogisticRegression(class_weight="balanced", random_state=42)),
    ])


def train_classifier(data_path=SAMPLE_CSV, model_path=MODEL_PATH):
    rows = load_complaints(data_path)
    texts = [(row.get("text") or "").strip() for row in rows]
    labels = [(row.get("category") or "").strip() for row in rows]
    prepared = [" ".join(tokenize(text)) for text in texts]
    counts = Counter(labels)

    if any(not text for text in prepared):
        raise ValueError("Every training row needs text with at least one usable word.")
    if set(counts) != set(CATEGORIES) or min(counts.values()) < 2:
        raise ValueError("Use all four app categories, with at least two examples in each.")
    if len(rows) < DEMO_SIZE + len(CATEGORIES):
        raise ValueError("Provide at least 14 complaints for the 10-example demo split.")

    train, demo = train_test_split(
        range(len(rows)), test_size=DEMO_SIZE, stratify=labels, random_state=42,
    )
    model = make_model()
    model.fit([prepared[i] for i in train], [labels[i] for i in train])

    expected = []
    predicted = []
    print(f"Training rows: {len(train)} | Held-out demo rows: {len(demo)}")
    for i in demo:
        result = predict_complaint(texts[i], model=model)
        category = result["aiCategory"]
        expected.append(labels[i])
        predicted.append(category)
        print(f"{category:14} {result['urgencyScore']:.2f} | expected {labels[i]} | {texts[i]}")

    print(f"Held-out accuracy: {accuracy_score(expected, predicted):.0%}")
    print(f"Held-out macro F1: {f1_score(expected, predicted, labels=CATEGORIES, average='macro', zero_division=0):.2f}")

    # The exported demo model uses all labeled examples after evaluation.
    model.fit(prepared, labels)
    model_path = Path(model_path)
    model_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, model_path)
    print(f"Saved model trained on all {len(rows)} complaints to {model_path}")
    return model_path


def main():
    parser = argparse.ArgumentParser(description="Train the DeliciousBite complaint classifier.")
    parser.add_argument("--data", type=Path, default=SAMPLE_CSV, help="Labeled complaint CSV")
    parser.add_argument("--model", type=Path, default=MODEL_PATH, help="Output model")
    args = parser.parse_args()
    try:
        train_classifier(args.data, args.model)
    except (FileNotFoundError, ValueError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()