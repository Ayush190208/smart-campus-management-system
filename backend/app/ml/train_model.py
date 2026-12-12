
from pathlib import Path

import joblib
import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.dummy import DummyRegressor
from sklearn.ensemble import RandomForestRegressor
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

from app.ml.data_loader import load_complaint_data


# Project paths
ML_DIR = Path(__file__).resolve().parent
MODEL_PATH = ML_DIR / "complaint_resolution_model.joblib"

# Minimum records required before attempting model training
MINIMUM_RECORDS = 50


def build_preprocessor():
    """Convert complaint text and categories into ML features."""

    return ColumnTransformer(
        transformers=[
            (
                "text",
                TfidfVectorizer(
                    max_features=500,
                    ngram_range=(1, 2)
                ),
                "complaint_text",
            ),
            (
                "categories",
                OneHotEncoder(handle_unknown="ignore"),
                ["department", "priority"],
            ),
        ]
    )


def train_model():

    # Load genuine resolved complaint records
    df = load_complaint_data()

    print("Total available records:", len(df))

    # Do not train with an insufficient dataset
    if len(df) < MINIMUM_RECORDS:
        print("\nTRAINING STOPPED")
        print(
            f"We need at least {MINIMUM_RECORDS} genuine "
            "resolved complaints before training."
        )
        print(
            f"Currently available: {len(df)} records."
        )
        print(
            "No model was trained or saved."
        )
        return

    # Combine title and description into one text feature
    df["complaint_text"] = (
        df["title"].astype(str)
        + " "
        + df["description"].astype(str)
    )

    X = df[
        ["complaint_text", "department", "priority"]
    ]

    y = df["resolution_time_hours"]

    # Split data into training and testing sets
    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.20,
        random_state=42,
    )

    # Baseline: predict the average training resolution time
    baseline = Pipeline(
        steps=[
            ("preprocessor", build_preprocessor()),
            ("model", DummyRegressor(strategy="mean")),
        ]
    )

    # Random Forest regression model
    random_forest = Pipeline(
        steps=[
            ("preprocessor", build_preprocessor()),
            (
                "model",
                RandomForestRegressor(
                    n_estimators=200,
                    random_state=42,
                    min_samples_leaf=2,
                ),
            ),
        ]
    )

    models = {
        "Baseline": baseline,
        "Random Forest": random_forest,
    }

    results = []

    for name, model in models.items():

        model.fit(X_train, y_train)

        predictions = model.predict(X_test)

        mae = mean_absolute_error(
            y_test,
            predictions
        )

        results.append((name, mae, model))

        print(f"{name} MAE: {mae:.2f} hours")

    # Select the model with the lower test MAE
    best_name, best_mae, best_model = min(
        results,
        key=lambda result: result[1]
    )

    # Save the selected model and its metadata
    model_data = {
        "model": best_model,
        "model_name": best_name,
        "mae_hours": best_mae,
        "training_records": len(X_train),
        "testing_records": len(X_test),
        "feature_columns": list(X.columns),
    }

    joblib.dump(model_data, MODEL_PATH)

    print("\nTraining completed!")
    print("Selected model:", best_name)
    print(f"Test MAE: {best_mae:.2f} hours")
    print("Saved model to:", MODEL_PATH)


if __name__ == "__main__":
    train_model()
