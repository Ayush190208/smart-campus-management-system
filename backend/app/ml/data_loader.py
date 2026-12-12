
from pathlib import Path

import pandas as pd


# Locate the backend folder automatically
BACKEND_DIR = Path(__file__).resolve().parents[2]

# Locate our CSV dataset
DATASET_PATH = BACKEND_DIR / "data" / "resolved_complaints.csv"


# Columns required for ML training
REQUIRED_COLUMNS = [
    "complaint_id",
    "title",
    "description",
    "department",
    "priority",
    "created_at",
    "resolved_at",
    "resolution_time_hours",
]


def load_complaint_data():
    """Load and validate the resolved complaints dataset."""

    # Check whether the CSV file exists
    if not DATASET_PATH.exists():
        raise FileNotFoundError(
            f"Dataset not found: {DATASET_PATH}"
        )

    # Read the CSV file
    df = pd.read_csv(DATASET_PATH)

    # Check required columns
    missing_columns = [
        column
        for column in REQUIRED_COLUMNS
        if column not in df.columns
    ]

    if missing_columns:
        raise ValueError(
            f"Missing columns: {missing_columns}"
        )

    # Check for an empty dataset
    if df.empty:
        raise ValueError("The dataset contains no records.")

    # Convert resolution time into numeric values
    df["resolution_time_hours"] = pd.to_numeric(
        df["resolution_time_hours"],
        errors="coerce"
    )

    # Reject missing or invalid values
    if df[REQUIRED_COLUMNS].isnull().any().any():
        raise ValueError(
            "The dataset contains missing or invalid values."
        )

    # Resolution time must be positive
    if (df["resolution_time_hours"] <= 0).any():
        raise ValueError(
            "Resolution time must be greater than zero."
        )

    # Remove duplicate complaint records
    df = df.drop_duplicates(subset=["complaint_id"])

    return df


if __name__ == "__main__":

    complaints = load_complaint_data()

    print("\nDataset loaded successfully!")

    print("\nNumber of complaints:", len(complaints))

    print("\nDataset preview:")
    print(
        complaints[
            ["title", "department", "priority",
             "resolution_time_hours"]
        ].to_string(index=False)
    )

    print(
        "\nAverage resolution time:",
        round(
            complaints["resolution_time_hours"].mean(),
            2
        ),
        "hours"
    )
