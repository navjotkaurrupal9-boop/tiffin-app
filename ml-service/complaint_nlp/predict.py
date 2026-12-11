"""
Owner: Gurleen
Task 3.7: predict a complaint category and a separate triage score.
Status: done (step 3.7)
"""

import argparse
import json
import re
from pathlib import Path

import joblib

if __package__:
    from .preprocess_text import clean_text, tokenize
else:
    from preprocess_text import clean_text, tokenize

MODEL_PATH = Path(__file__).with_name("complaint_classifier.joblib")

SAFETY_CUES = re.compile(
    r"\b(?:food poisoning|allergic reaction|breathing trouble|cannot breathe|"
    r"got sick|fell ill|vomit(?:ed|ing)?|spoiled|mouldy|moldy|"
    r"glass (?:in|inside)|undercooked chicken)\b"
)
SERVICE_CUES = re.compile(
    r"\b(?:never arriv(?:ed|es)|(?:did not|didn t) arrive|not delivered|"
    r"nobody came|missing (?:meal|tiffin)|(?:no|without) (?:meal|lunch)|"
    r"very late|(?:an?|two|three) hours? late|stale|"
    r"smell(?:ed|s) bad|hair in)\b"
)


def urgency_score(text):
    """Return a staff-triage score based on explicit cues in the complaint."""
    cleaned = clean_text(text)
    if SAFETY_CUES.search(cleaned):
        return 0.95
    if SERVICE_CUES.search(cleaned):
        return 0.65
    return 0.25


def load_model(path=MODEL_PATH):
    """Load the model generated locally by train_classifier.py."""
    path = Path(path)
    if not path.is_file():
        raise FileNotFoundError(f"Model missing at {path}. Run train_classifier.py first.")
    return joblib.load(path)


def predict_complaint(text, model=None):
    """Return the app's AI fields as a JSON-serializable dictionary."""
    if not isinstance(text, str) or not text.strip():
        raise ValueError("Enter a complaint description.")

    if model is None:
        model = load_model()

    features = model.named_steps["tfidf"].transform([" ".join(tokenize(text))])
    category = model.named_steps["classifier"].predict(features)[0] if features.nnz else "other"
    return {"aiCategory": str(category), "urgencyScore": urgency_score(text)}


def main():
    parser = argparse.ArgumentParser(description="Classify a DeliciousBite complaint.")
    parser.add_argument("text", help="Complaint description")
    parser.add_argument("--model", type=Path, default=MODEL_PATH, help="Local trained model")
    args = parser.parse_args()

    try:
        result = predict_complaint(args.text, model=load_model(args.model))
    except (FileNotFoundError, ValueError) as error:
        parser.error(str(error))
    print(json.dumps(result))


if __name__ == "__main__":
    main()