"""CLI utility to create or promote an InterviewMate admin account."""

import argparse
from sqlalchemy import select

from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models.user import User


def ensure_admin(email: str, password: str, full_name: str) -> None:
    normalized = email.strip().lower()
    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.email == normalized))
        if user is None:
            user = User(
                full_name=full_name.strip(),
                email=normalized,
                hashed_password=hash_password(password),
                role="admin",
                is_active=True,
            )
            db.add(user)
            db.commit()
            print(f"Created admin user: {normalized}")
        else:
            user.role = "admin"
            user.is_active = True
            if password:
                user.hashed_password = hash_password(password)
            db.commit()
            print(f"Promoted existing user to admin: {normalized}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Create or promote an admin user.")
    parser.add_argument("--email", required=True, help="Admin email address")
    parser.add_argument("--password", required=True, help="Admin password (min 8 chars)")
    parser.add_argument("--name", default="Platform Admin", help="Full name")
    args = parser.parse_args()
    ensure_admin(args.email, args.password, args.name)


if __name__ == "__main__":
    main()
