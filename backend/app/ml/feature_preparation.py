
from app.ml.data_loader import load_complaint_data


def prepare_features():
    """
    Separate complaint information into:
    X = Input features
    y = Target (actual resolution time in hours)
    """

    # Load and validate the complaint dataset
    df = load_complaint_data()

    # Input features available when a complaint is submitted
    X = df[
        [
            "title",
            "description",
            "department",
            "priority",
        ]
    ].copy()

    # Target value that the model will eventually learn to predict
    y = df["resolution_time_hours"].copy()

    # Convert text columns to strings and remove extra spaces
    for column in ["title", "description", "department", "priority"]:
        X[column] = X[column].astype(str).str.strip()

    # Return input features and target separately
    return X, y


if __name__ == "__main__":

    X, y = prepare_features()

    print("\nFeature preparation successful!")

    print("\nInput features (X):")
    print(X.to_string(index=False))

    print("\nTarget values (y):")
    print(y.to_list())

    print("\nNumber of input records:", len(X))
    print("Number of target records:", len(y))

    print("\nInput columns:", list(X.columns))
