# ml-service/ (Python + FastAPI)

Separate AI/ML microservice. Cloud Functions talk to it only over REST.

```bash
cd ml-service
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app:app --reload
```
Keep large datasets and trained model files out of Git (see `.gitignore`).
