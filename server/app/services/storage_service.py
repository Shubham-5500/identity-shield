import json
import sqlite3
from pathlib import Path

DB_PATH = Path("screening_history.db")


def init_db() -> None:
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS screenings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                created_at TEXT NOT NULL,
                document_type TEXT NOT NULL,
                overall_status TEXT NOT NULL,
                risk_score INTEGER NOT NULL,
                trust_score INTEGER NOT NULL,
                reasons_json TEXT NOT NULL
            )
            """
        )
        conn.commit()


def record_screening(evaluation: dict) -> None:
    init_db()
    doc_type = (evaluation.get("report") or {}).get("document_type", "UNKNOWN")
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            """
            INSERT INTO screenings (
                created_at, document_type, overall_status, risk_score, trust_score, reasons_json
            ) VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                evaluation["report"]["generated_at"],
                doc_type,
                evaluation["overall_status"],
                evaluation["risk_score"],
                evaluation["trust_score"],
                json.dumps(evaluation.get("reasons", [])),
            ),
        )
        conn.commit()


def get_history_summary(limit: int = 20) -> dict:
    init_db()
    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            "SELECT * FROM screenings ORDER BY id DESC LIMIT ?", (limit,)
        ).fetchall()
        counts_row = conn.execute(
            """
            SELECT
                COUNT(*) AS total,
                SUM(CASE WHEN overall_status = 'VERIFIED_GENUINE' THEN 1 ELSE 0 END) AS verified,
                SUM(CASE WHEN overall_status = 'FLAGGED_FOR_REVIEW' THEN 1 ELSE 0 END) AS review,
                SUM(CASE WHEN overall_status = 'HIGH_RISK_FAKE' THEN 1 ELSE 0 END) AS high_risk
            FROM screenings
            """
        ).fetchone()

    items = [
        {
            "id": r["id"],
            "created_at": r["created_at"],
            "document_type": r["document_type"],
            "overall_status": r["overall_status"],
            "risk_score": r["risk_score"],
            "trust_score": r["trust_score"],
            "reasons": json.loads(r["reasons_json"]),
        }
        for r in rows
    ]

    return {
        "summary": {
            "total": counts_row["total"] or 0,
            "verified": counts_row["verified"] or 0,
            "review": counts_row["review"] or 0,
            "high_risk": counts_row["high_risk"] or 0,
        },
        "history": items,
    }