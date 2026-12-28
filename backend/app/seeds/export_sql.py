"""Export complete standalone MySQL/MariaDB setup script to database/interviewmate_setup.sql."""

import json
from pathlib import Path
import pymysql

from app.core.config import get_settings
from app.seeds.seed_catalog import DEFAULT_CATEGORIES, DEFAULT_ROLES
from app.seeds.seed_coding import SEED_CODING_QUESTIONS
from app.seeds.seed_questions import ALL_SEED_QUESTIONS


def _esc(val: object) -> str:
    if val is None:
        return "NULL"
    s = (
        str(val)
        .replace("\\", "\\\\")
        .replace("'", "\\'")
        .replace("\n", "\\n")
        .replace("\r", "\\r")
    )
    return f"'{s}'"


def main() -> None:
    settings = get_settings()
    conn = pymysql.connect(
        host=settings.DB_HOST,
        port=settings.DB_PORT,
        user=settings.DB_USER,
        password=settings.DB_PASSWORD,
        database=settings.DB_NAME,
        charset="utf8mb4",
    )
    cur = conn.cursor()

    tables = [
        "users",
        "password_reset_tokens",
        "contact_inquiries",
        "user_preferences",
        "job_roles",
        "categories",
        "questions",
        "interviews",
        "interview_questions",
        "resumes",
        "job_descriptions",
        "resume_analyses",
        "documents",
        "document_chunks",
        "coding_questions",
        "coding_submissions",
        "learning_roadmaps",
        "learning_tasks",
        "job_applications",
        "alembic_version",
    ]

    lines = [
        "-- InterviewMate Complete Database Setup Script (MySQL / MariaDB / XAMPP)",
        "-- Import via phpMyAdmin or: mysql -u root -p < database/interviewmate_setup.sql",
        "CREATE DATABASE IF NOT EXISTS `interviewmate` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;",
        "USE `interviewmate`;",
        "SET FOREIGN_KEY_CHECKS = 0;",
        "",
    ]

    for tbl in tables:
        cur.execute(f"SHOW CREATE TABLE `{tbl}`")
        ddl = cur.fetchone()[1]
        ddl = ddl.replace(f"CREATE TABLE `{tbl}`", f"CREATE TABLE IF NOT EXISTS `{tbl}`", 1)
        lines.append(ddl + ";")
        lines.append("")

    cur.execute("SELECT version_num FROM alembic_version")
    ver = cur.fetchone()
    if ver:
        lines.append(
            f"INSERT IGNORE INTO `alembic_version` (`version_num`) VALUES ({_esc(ver[0])});"
        )
        lines.append("")

    lines.append("-- Default Job Roles (10)")
    for r in DEFAULT_ROLES:
        lines.append(
            f"INSERT IGNORE INTO `job_roles` (`name`, `is_active`, `created_at`) VALUES ({_esc(r)}, 1, UTC_TIMESTAMP());"
        )
    lines.append("")

    lines.append("-- Default Categories (5)")
    for c in DEFAULT_CATEGORIES:
        lines.append(
            f"INSERT IGNORE INTO `categories` (`name`, `is_active`, `created_at`) VALUES ({_esc(c)}, 1, UTC_TIMESTAMP());"
        )
    lines.append("")

    lines.append("-- Seeded Interview Questions (200)")
    for q in ALL_SEED_QUESTIONS:
        lines.append(
            "INSERT INTO `questions` "
            "(`question_text`, `role`, `category`, `difficulty`, `experience_level`, "
            "`expected_concepts`, `evaluation_keywords`, `sample_answer`, `is_active`, `created_at`, `updated_at`) "
            f"SELECT {_esc(q['question_text'])}, {_esc(q['role'])}, {_esc(q['category'])}, "
            f"{_esc(q['difficulty'])}, {_esc(q['experience_level'])}, "
            f"{_esc(json.dumps(q['expected_concepts']))}, {_esc(json.dumps(q['evaluation_keywords']))}, "
            f"{_esc(q['sample_answer'])}, 1, UTC_TIMESTAMP(), UTC_TIMESTAMP() "
            f"WHERE NOT EXISTS (SELECT 1 FROM `questions` WHERE `question_text` = {_esc(q['question_text'])});"
        )

    lines.append("")
    lines.append("-- Seeded Coding Interview Problems")
    for cq in SEED_CODING_QUESTIONS:
        lines.append(
            "INSERT INTO `coding_questions` "
            "(`slug`, `title`, `difficulty`, `topic`, `description`, `constraints`, `examples`, "
            "`starter_code`, `test_cases`, `is_active`, `created_at`) "
            f"SELECT {_esc(cq['slug'])}, {_esc(cq['title'])}, {_esc(cq['difficulty'])}, "
            f"{_esc(cq['topic'])}, {_esc(cq['description'])}, "
            f"{_esc(json.dumps(cq['constraints']))}, "
            f"{_esc(json.dumps(cq['examples']))}, {_esc(json.dumps(cq['starter_code']))}, "
            f"{_esc(json.dumps(cq['test_cases']))}, 1, UTC_TIMESTAMP() "
            f"WHERE NOT EXISTS (SELECT 1 FROM `coding_questions` WHERE `slug` = {_esc(cq['slug'])});"
        )

    lines.append("")
    lines.append("SET FOREIGN_KEY_CHECKS = 1;")

    out_path = Path(__file__).resolve().parents[3] / "database" / "interviewmate_setup.sql"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text("\n".join(lines), encoding="utf-8")
    print(f"Generated {out_path} ({len(lines)} lines)")
    conn.close()


if __name__ == "__main__":
    main()
