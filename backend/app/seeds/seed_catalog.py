"""Idempotent seed script for default JobRole and Category catalog entries."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models.catalog import Category, JobRole

DEFAULT_ROLES = [
    "Python Developer",
    "Java Developer",
    "JavaScript Developer",
    "React Developer",
    "Frontend Developer",
    "Backend Developer",
    "Full Stack Developer",
    "Data Analyst",
    "Software Engineer",
    "UI/UX Designer",
]

DEFAULT_CATEGORIES = [
    "Technical",
    "HR",
    "Behavioral",
    "Coding",
    "Role-based",
]


def seed_catalog(db: Session) -> tuple[int, int]:
    """Ensure default job roles and categories exist in the database."""
    existing_roles = set(db.scalars(select(JobRole.name)).all())
    existing_cats = set(db.scalars(select(Category.name)).all())

    added_roles = 0
    for name in DEFAULT_ROLES:
        if name not in existing_roles:
            db.add(JobRole(name=name, is_active=True))
            added_roles += 1

    added_cats = 0
    for name in DEFAULT_CATEGORIES:
        if name not in existing_cats:
            db.add(Category(name=name, is_active=True))
            added_cats += 1

    if added_roles or added_cats:
        db.commit()

    return added_roles, added_cats


def main() -> None:
    with SessionLocal() as db:
        roles_added, cats_added = seed_catalog(db)
        print(f"Catalog seed complete: roles_added={roles_added}, categories_added={cats_added}")


if __name__ == "__main__":
    main()
