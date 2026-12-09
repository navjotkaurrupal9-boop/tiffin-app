# Owner: Gurleen
# Step 1.5 - Complaint NLP: clean and tokenise complaint text.
#
# Input : sample_complaints.csv  with columns  text, category
#         (categories: wrong_item, late_delivery, quality, other - same as the app)
# Output: the same rows plus a "tokens" column (list of clean words)
#
# Run it:   python preprocess_text.py
# Needs only plain Python + the standard library (no downloads).
# Later, the classifier (step 3.7) will reuse clean_text() and tokenize().

import csv
import re
from pathlib import Path

SAMPLE_CSV = Path(__file__).with_name("sample_complaints.csv")

# Common words that carry no meaning for deciding the category.
# NOTE: we keep words like "not", "no", "only", "instead", "late", "wrong" on purpose,
# because they matter for complaints.
STOP_WORDS = {
    "a", "an", "the", "i", "me", "my", "mine", "is", "was", "were", "am", "are", "be",
    "it", "its", "this", "that", "to", "of", "in", "on", "at", "for", "and", "or", "but",
    "with", "have", "had", "has", "got", "get", "please", "just", "very", "so", "they",
    "we", "you", "your", "do", "did", "can", "will", "would", "again", "today",
}


def clean_text(text):
    """Lowercase, remove punctuation and numbers, collapse extra spaces."""
    text = str(text).lower()
    text = re.sub(r"[^a-z\s]", " ", text)      # keep only letters and spaces
    text = re.sub(r"\s+", " ", text).strip()
    return text


def tokenize(text):
    """Split the cleaned text into words and remove stop words and 1-letter words."""
    return [w for w in clean_text(text).split() if w not in STOP_WORDS and len(w) > 1]


def load_complaints(path=SAMPLE_CSV):
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def preprocess(rows):
    """Add 'clean' and 'tokens' to every row."""
    return [{**r, "clean": clean_text(r["text"]), "tokens": tokenize(r["text"])} for r in rows]


if __name__ == "__main__":
    rows = preprocess(load_complaints())
    print(f"Total complaints: {len(rows)}\n")
    for r in rows[::4][:10]:                     # 10 examples across all categories
        print(f"[{r['category']}]")
        print("  original:", r["text"])
        print("  cleaned :", r["clean"])
        print("  tokens  :", r["tokens"], "\n")
