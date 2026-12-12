
from pathlib import Path

import joblib
import pandas as pd


# Location of the saved ML model
ML_DIR = Path(__file__).resolve().parent

MODEL_PATH = ML_DIR / "complaint_resolution_model.joblib"


def predict_resolution_time(
    title: str,
    description: str,
    department: str,
    priority: str,
):
    """
    Predict the expected complaint resolution time.

    Returns an unavailable response if a trained model
    has not yet been created.
    """

    # Check whether a trained model exists
    if not MODEL_PATH.exists():
        return {
            "available": False,
            "message": (
                "ML predictions are not available yet. "
                "More genuine resolved complaints are "
                "required to train and validate the model."
            ),
        }

    # Load the saved model and its metadata
    model_data = joblib.load(MODEL_PATH)

    model = model_data["model"]

    # Prepare the new complaint in the same format
    # that was used during model training
    complaint_text = (
        str(title).strip()
        + " "
        + str(description).strip()
    )

    input_data = pd.DataFrame(
        [
            {
                "complaint_text": complaint_text,
                "department": str(department).strip(),
                "priority": str(priority).strip(),
            }
        ]
    )

    # Generate the prediction
    predicted_hours = float(
        model.predict(input_data)[0]
    )

    # Prevent negative or invalid predictions
    if not pd.notna(predicted_hours) or predicted_hours <= 0:
        return {
            "available": False,
            "message": (
                "The model returned an invalid prediction."
            ),
        }

    return {
        "available": True,
        "predicted_resolution_time_hours": round(
            predicted_hours, 2
        ),
        "predicted_resolution_time_days": round(
            predicted_hours / 24, 2
        ),
        "model_name": model_data["model_name"],
        "mae_hours": round(
            float(model_data["mae_hours"]), 2
        ),
        "experimental": True,
    }


if __name__ == "__main__":

    # Example complaint for testing
    result = predict_resolution_time(
        title="Electricity problem in hostel",
        description=(
            "The electricity supply in my hostel room "
            "is not working."
        ),
        department="Electrical Maintenance",
        priority="high",
    )

    print("\nPrediction result:")
    print(result)
