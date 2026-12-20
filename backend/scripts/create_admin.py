from getpass import getpass

from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models import Role, User


ROLE_DATA = [
    ("scrutiny_officer", "Performs initial application scrutiny"),
    ("reviewing_officer", "Reviews documents and discrepancies"),
    ("decision_officer", "Records final application decisions"),
    ("administrator", "Manages application users and roles"),
]


def main():
    db = SessionLocal()

    try:
        # Create roles if they don't already exist.
        for role_name, description in ROLE_DATA:
            existing_role = db.query(Role).filter(
                Role.name == role_name
            ).first()

            if existing_role is None:
                db.add(Role(name=role_name, description=description))

        db.commit()

        email = input("Administrator email: ").strip().lower()
        full_name = input("Administrator full name: ").strip()
        password = getpass("Administrator password: ")
        confirm_password = getpass("Confirm password: ")

        if not email or not full_name:
            raise ValueError("Name and email are required.")

        if len(password) < 12:
            raise ValueError("Password must be at least 12 characters.")

        if password != confirm_password:
            raise ValueError("Passwords do not match.")

        existing_user = db.query(User).filter(
            User.email == email
        ).first()

        if existing_user:
            raise ValueError("A user with this email already exists.")

        admin_role = db.query(Role).filter(
            Role.name == "administrator"
        ).first()

        admin_user = User(
            full_name=full_name,
            email=email,
            password_hash=hash_password(password),
            roles=[admin_role]
        )

        db.add(admin_user)
        db.commit()

        print(f"Administrator created successfully: {email}")

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


if __name__ == "__main__":
    main()