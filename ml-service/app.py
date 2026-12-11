"""
Owner: Navjot
Task: FastAPI entrypoint and routes (complaint triage + demand forecast). Runs locally: uvicorn app:app --reload (port 8000). Enable CORS for http://localhost:5173.
Status: not started
"""
"""Task 3.9: local API for DeliciousBite's trained ML models."""

from functools import lru_cache
from typing import Annotated, Literal

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, StringConstraints

from complaint_nlp.predict import load_model as load_complaint_model
from complaint_nlp.predict import predict_complaint
from forecasting.predict import forecast_demand
from forecasting.predict import load_model as load_forecast_model

app = FastAPI(title="DeliciousBite ML Service")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

# Load each model once on demand. Restart the server after retraining.
get_complaint_model = lru_cache(maxsize=1)(load_complaint_model)
get_forecast_model = lru_cache(maxsize=1)(load_forecast_model)


class ComplaintRequest(BaseModel):
    text: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1)
    ] = Field(examples=["The food was spoiled and I got sick."])


class ComplaintPrediction(BaseModel):
    aiCategory: Literal["wrong_item", "late_delivery", "quality", "other"]
    urgencyScore: float = Field(ge=0, le=1)


class ForecastRow(BaseModel):
    menuId: str
    optionId: str
    predictedCount: int = Field(ge=0)
    actualCount: int | None
    modelVersion: str


@app.post("/classify", response_model=ComplaintPrediction)
def classify(payload: ComplaintRequest):
    """Classify complaint text and suggest an urgency score for staff review."""
    try:
        model = get_complaint_model()
    except FileNotFoundError as error:
        raise HTTPException(
            status_code=503,
            detail="Train the complaint classifier before using this endpoint.",
        ) from error

    return predict_complaint(payload.text, model=model)


@app.get("/forecast", response_model=list[ForecastRow])
def forecast(
    menuId: Annotated[
        str,
        Query(
            pattern=r"^\d{4}-\d{2}-\d{2}$",
            description="Menu date in YYYY-MM-DD format",
        ),
    ],
):
    """Return predicted meal counts for a date after the training period."""
    try:
        model = get_forecast_model()
    except FileNotFoundError as error:
        raise HTTPException(
            status_code=503,
            detail="Train the demand forecast model before using this endpoint.",
        ) from error

    try:
        return forecast_demand(menuId, model=model)
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error