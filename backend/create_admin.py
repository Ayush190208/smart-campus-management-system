
from getpass import getpass

from app.database import SessionLocal
from app.models.user import User
from app.core.security import hash_password


def create_admin():
    db = SessionLocal()

    try:
        # Check whether an admin already exists
        existing_admin = (
            db.query(User)
            .filter(User.role == "admin")
            .first()
        )

        if existing_admin:
            print("An admin account already exists.")
            print("Admin creation stopped.")
            return

        print("\n--- Create First Admin Account ---")

        full_name = input("Enter admin full name: ").strip()
        email = input("Enter admin email: ").strip().lower()

        # Check whether the email is already registered
        existing_user = (
            db.query(User)
            .filter(User.email == email)
            .first()
        )

        if existing_user:
            print("This email is already registered.")
            print("Please use another email.")
            return

        password = getpass("Enter admin password: ")
        confirm_password = getpass("Confirm admin password: ")

        if len(password) < 8:
            print("Password must contain at least 8 characters.")
            return

        if password != confirm_password:
            print("Passwords do not match.")
            return

        # Hash the password before storing it
        hashed_password = hash_password(password)

        new_admin = User(
            full_name=full_name,
            email=email,
            password_hash=hashed_password,
            role="admin"
        )

        db.add(new_admin)
        db.commit()
        db.refresh(new_admin)

        print("\nAdmin account created successfully!")
        print("Name:", new_admin.full_name)
        print("Email:", new_admin.email)
        print("Role:", new_admin.role)

    except Exception as error:
        db.rollback()
        print("Admin creation failed:", error)

    finally:
        db.close()


if __name__ == "__main__":
    create_admin()
