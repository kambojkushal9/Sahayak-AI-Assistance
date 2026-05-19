"""SQLite persistence layer for user profiles, saved schemes, tracking, feedback, auth, and chat history."""

import sqlite3
import json
import uuid
from datetime import datetime, timedelta
from pathlib import Path
from app.config import DB_PATH


class Database:
    """SQLite database manager for persistent storage."""

    def __init__(self, db_path: str = None):
        self.db_path = db_path or str(DB_PATH)
        Path(self.db_path).parent.mkdir(parents=True, exist_ok=True)
        self._init_tables()

    def _get_conn(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_tables(self):
        conn = self._get_conn()
        try:
            conn.executescript("""
                CREATE TABLE IF NOT EXISTS user_profiles (
                    user_id TEXT PRIMARY KEY,
                    profile_data TEXT DEFAULT '{}',
                    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
                );
                CREATE TABLE IF NOT EXISTS saved_schemes (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id TEXT NOT NULL,
                    scheme_id TEXT NOT NULL,
                    scheme_name TEXT DEFAULT '',
                    status TEXT DEFAULT 'saved',
                    saved_at TEXT DEFAULT CURRENT_TIMESTAMP,
                    UNIQUE(user_id, scheme_id)
                );
                CREATE TABLE IF NOT EXISTS tracking_events (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id TEXT NOT NULL,
                    scheme_id TEXT NOT NULL,
                    action TEXT NOT NULL,
                    timestamp TEXT DEFAULT CURRENT_TIMESTAMP
                );
                CREATE TABLE IF NOT EXISTS feedback (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id TEXT NOT NULL,
                    scheme_id TEXT,
                    rating INTEGER DEFAULT 0,
                    comment TEXT DEFAULT '',
                    timestamp TEXT DEFAULT CURRENT_TIMESTAMP
                );
                CREATE TABLE IF NOT EXISTS eligibility_history (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id TEXT NOT NULL,
                    profile_data TEXT DEFAULT '{}',
                    results_summary TEXT DEFAULT '{}',
                    timestamp TEXT DEFAULT CURRENT_TIMESTAMP
                );

                -- Auth: Users table
                CREATE TABLE IF NOT EXISTS users (
                    id TEXT PRIMARY KEY,
                    email TEXT UNIQUE NOT NULL,
                    name TEXT DEFAULT '',
                    password_hash TEXT DEFAULT '',
                    provider TEXT DEFAULT 'email',
                    avatar_url TEXT DEFAULT '',
                    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
                );

                -- Auth: OTP codes for password reset
                CREATE TABLE IF NOT EXISTS otp_codes (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    email TEXT NOT NULL,
                    code TEXT NOT NULL,
                    expires_at TEXT NOT NULL,
                    used INTEGER DEFAULT 0,
                    created_at TEXT DEFAULT CURRENT_TIMESTAMP
                );

                -- Chat: Persistent chat sessions
                CREATE TABLE IF NOT EXISTS chat_sessions (
                    id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL,
                    title TEXT DEFAULT 'New Chat',
                    language TEXT DEFAULT 'en',
                    goal TEXT DEFAULT '',
                    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
                );

                -- Chat: Messages within sessions
                CREATE TABLE IF NOT EXISTS chat_messages (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    session_id TEXT NOT NULL,
                    role TEXT NOT NULL,
                    content TEXT NOT NULL,
                    timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (session_id) REFERENCES chat_sessions(id)
                );

                -- Jobs: Saved job listings
                CREATE TABLE IF NOT EXISTS saved_jobs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id TEXT NOT NULL,
                    job_id TEXT NOT NULL,
                    title TEXT DEFAULT '',
                    company TEXT DEFAULT '',
                    apply_link TEXT DEFAULT '',
                    saved_at TEXT DEFAULT CURRENT_TIMESTAMP,
                    UNIQUE(user_id, job_id)
                );

                -- Resume: Cached analysis results
                CREATE TABLE IF NOT EXISTS resume_analyses (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id TEXT NOT NULL UNIQUE,
                    analysis_data TEXT DEFAULT '{}',
                    filename TEXT DEFAULT '',
                    analyzed_at TEXT DEFAULT CURRENT_TIMESTAMP
                );
            """)
            conn.commit()
        finally:
            conn.close()

    # ──────────────────────────────────────────────
    # Auth: User Management
    # ──────────────────────────────────────────────

    def create_user(self, email: str, name: str, password_hash: str = "",
                    provider: str = "email", avatar_url: str = "") -> dict:
        """Create a new user and return the user dict."""
        user_id = str(uuid.uuid4())
        conn = self._get_conn()
        try:
            conn.execute(
                "INSERT INTO users (id, email, name, password_hash, provider, avatar_url) "
                "VALUES (?, ?, ?, ?, ?, ?)",
                (user_id, email.lower().strip(), name, password_hash, provider, avatar_url))
            conn.commit()
            return {"id": user_id, "email": email.lower().strip(), "name": name,
                    "provider": provider, "avatar_url": avatar_url}
        except sqlite3.IntegrityError:
            return None  # email already exists
        finally:
            conn.close()

    def get_user_by_email(self, email: str) -> dict | None:
        """Get a user by email address."""
        conn = self._get_conn()
        try:
            row = conn.execute("SELECT * FROM users WHERE email=?",
                               (email.lower().strip(),)).fetchone()
            if row:
                return dict(row)
            return None
        finally:
            conn.close()

    def get_user_by_id(self, user_id: str) -> dict | None:
        """Get a user by ID."""
        conn = self._get_conn()
        try:
            row = conn.execute("SELECT * FROM users WHERE id=?", (user_id,)).fetchone()
            if row:
                return dict(row)
            return None
        finally:
            conn.close()

    def update_user_password(self, email: str, password_hash: str):
        """Update a user's password hash."""
        conn = self._get_conn()
        try:
            conn.execute("UPDATE users SET password_hash=?, updated_at=? WHERE email=?",
                         (password_hash, datetime.now().isoformat(), email.lower().strip()))
            conn.commit()
        finally:
            conn.close()

    # ──────────────────────────────────────────────
    # Auth: OTP Management
    # ──────────────────────────────────────────────

    def save_otp(self, email: str, code: str, expiry_minutes: int = 10):
        """Save an OTP code with expiry time."""
        conn = self._get_conn()
        try:
            expires_at = (datetime.now() + timedelta(minutes=expiry_minutes)).isoformat()
            # Invalidate previous OTPs for this email
            conn.execute("UPDATE otp_codes SET used=1 WHERE email=? AND used=0",
                         (email.lower().strip(),))
            conn.execute("INSERT INTO otp_codes (email, code, expires_at) VALUES (?, ?, ?)",
                         (email.lower().strip(), code, expires_at))
            conn.commit()
        finally:
            conn.close()

    def verify_otp(self, email: str, code: str, mark_used: bool = True) -> bool:
        """Verify an OTP code. Returns True if valid."""
        conn = self._get_conn()
        try:
            row = conn.execute(
                "SELECT * FROM otp_codes WHERE email=? AND code=? AND used=0 "
                "ORDER BY created_at DESC LIMIT 1",
                (email.lower().strip(), code)).fetchone()
            if not row:
                return False
            # Check expiry
            expires_at = datetime.fromisoformat(row["expires_at"])
            if datetime.now() > expires_at:
                return False
            # Mark as used if requested
            if mark_used:
                conn.execute("UPDATE otp_codes SET used=1 WHERE id=?", (row["id"],))
                conn.commit()
            return True
        finally:
            conn.close()

    # ──────────────────────────────────────────────
    # Chat: Session & Message Persistence
    # ──────────────────────────────────────────────

    def create_chat_session(self, session_id: str, user_id: str, title: str = "New Chat",
                            language: str = "en", goal: str = "") -> dict:
        """Create a new chat session."""
        conn = self._get_conn()
        try:
            conn.execute(
                "INSERT OR IGNORE INTO chat_sessions (id, user_id, title, language, goal) "
                "VALUES (?, ?, ?, ?, ?)",
                (session_id, user_id, title, language, goal))
            conn.commit()
            return {"id": session_id, "user_id": user_id, "title": title,
                    "language": language, "goal": goal}
        finally:
            conn.close()

    def update_chat_session_title(self, session_id: str, title: str):
        """Update a chat session's title."""
        conn = self._get_conn()
        try:
            conn.execute("UPDATE chat_sessions SET title=?, updated_at=? WHERE id=?",
                         (title, datetime.now().isoformat(), session_id))
            conn.commit()
        finally:
            conn.close()

    def save_chat_message(self, session_id: str, role: str, content: str):
        """Save a chat message to a session."""
        conn = self._get_conn()
        try:
            conn.execute("INSERT INTO chat_messages (session_id, role, content) VALUES (?, ?, ?)",
                         (session_id, role, content))
            conn.execute("UPDATE chat_sessions SET updated_at=? WHERE id=?",
                         (datetime.now().isoformat(), session_id))
            conn.commit()
        finally:
            conn.close()

    def get_user_chat_sessions(self, user_id: str, limit: int = 50) -> list[dict]:
        """Get all chat sessions for a user, most recent first."""
        conn = self._get_conn()
        try:
            rows = conn.execute(
                "SELECT cs.*, (SELECT COUNT(*) FROM chat_messages WHERE session_id=cs.id) as message_count "
                "FROM chat_sessions cs WHERE cs.user_id=? ORDER BY cs.updated_at DESC LIMIT ?",
                (user_id, limit)).fetchall()
            return [dict(r) for r in rows]
        finally:
            conn.close()

    def get_chat_messages(self, session_id: str) -> list[dict]:
        """Get all messages for a chat session."""
        conn = self._get_conn()
        try:
            rows = conn.execute(
                "SELECT * FROM chat_messages WHERE session_id=? ORDER BY timestamp ASC",
                (session_id,)).fetchall()
            return [dict(r) for r in rows]
        finally:
            conn.close()

    def delete_chat_session(self, session_id: str):
        """Delete a chat session and its messages."""
        conn = self._get_conn()
        try:
            conn.execute("DELETE FROM chat_messages WHERE session_id=?", (session_id,))
            conn.execute("DELETE FROM chat_sessions WHERE id=?", (session_id,))
            conn.commit()
        finally:
            conn.close()

    # ──────────────────────────────────────────────
    # User Profiles (existing)
    # ──────────────────────────────────────────────

    def save_user_profile(self, user_id: str, profile: dict):
        conn = self._get_conn()
        try:
            conn.execute(
                "INSERT INTO user_profiles (user_id, profile_data, updated_at) VALUES (?, ?, ?) "
                "ON CONFLICT(user_id) DO UPDATE SET profile_data=?, updated_at=?",
                (user_id, json.dumps(profile), datetime.now().isoformat(),
                 json.dumps(profile), datetime.now().isoformat()))
            conn.commit()
        finally:
            conn.close()

    def get_user_profile(self, user_id: str) -> dict | None:
        conn = self._get_conn()
        try:
            row = conn.execute("SELECT * FROM user_profiles WHERE user_id=?", (user_id,)).fetchone()
            if row:
                return {"user_id": row["user_id"], "profile": json.loads(row["profile_data"]),
                        "created_at": row["created_at"], "updated_at": row["updated_at"]}
            return None
        finally:
            conn.close()

    # --- Saved Schemes ---
    def save_scheme(self, user_id: str, scheme_id: str, scheme_name: str = ""):
        conn = self._get_conn()
        try:
            conn.execute(
                "INSERT OR REPLACE INTO saved_schemes (user_id, scheme_id, scheme_name) VALUES (?, ?, ?)",
                (user_id, scheme_id, scheme_name))
            conn.commit()
        finally:
            conn.close()

    def remove_saved_scheme(self, user_id: str, scheme_id: str):
        conn = self._get_conn()
        try:
            conn.execute("DELETE FROM saved_schemes WHERE user_id=? AND scheme_id=?", (user_id, scheme_id))
            conn.commit()
        finally:
            conn.close()

    def get_saved_schemes(self, user_id: str) -> list[dict]:
        conn = self._get_conn()
        try:
            rows = conn.execute("SELECT * FROM saved_schemes WHERE user_id=? ORDER BY saved_at DESC", (user_id,)).fetchall()
            return [dict(r) for r in rows]
        finally:
            conn.close()

    # --- Tracking ---
    def track_event(self, user_id: str, scheme_id: str, action: str):
        conn = self._get_conn()
        try:
            conn.execute("INSERT INTO tracking_events (user_id, scheme_id, action) VALUES (?, ?, ?)",
                         (user_id, scheme_id, action))
            conn.commit()
        finally:
            conn.close()

    def get_tracking_history(self, user_id: str, limit: int = 50) -> list[dict]:
        conn = self._get_conn()
        try:
            rows = conn.execute("SELECT * FROM tracking_events WHERE user_id=? ORDER BY timestamp DESC LIMIT ?",
                                (user_id, limit)).fetchall()
            return [dict(r) for r in rows]
        finally:
            conn.close()

    # --- Feedback ---
    def save_feedback(self, user_id: str, rating: int, comment: str = "", scheme_id: str = None):
        conn = self._get_conn()
        try:
            conn.execute("INSERT INTO feedback (user_id, scheme_id, rating, comment) VALUES (?, ?, ?, ?)",
                         (user_id, scheme_id, rating, comment))
            conn.commit()
        finally:
            conn.close()

    def get_feedback(self, user_id: str = None, limit: int = 50) -> list[dict]:
        conn = self._get_conn()
        try:
            if user_id:
                rows = conn.execute("SELECT * FROM feedback WHERE user_id=? ORDER BY timestamp DESC LIMIT ?",
                                    (user_id, limit)).fetchall()
            else:
                rows = conn.execute("SELECT * FROM feedback ORDER BY timestamp DESC LIMIT ?", (limit,)).fetchall()
            return [dict(r) for r in rows]
        finally:
            conn.close()

    # --- Eligibility History ---
    def save_eligibility_check(self, user_id: str, profile: dict, results_summary: dict):
        conn = self._get_conn()
        try:
            conn.execute("INSERT INTO eligibility_history (user_id, profile_data, results_summary) VALUES (?, ?, ?)",
                         (user_id, json.dumps(profile), json.dumps(results_summary)))
            conn.commit()
        finally:
            conn.close()

    def get_eligibility_history(self, user_id: str, limit: int = 10) -> list[dict]:
        conn = self._get_conn()
        try:
            rows = conn.execute("SELECT * FROM eligibility_history WHERE user_id=? ORDER BY timestamp DESC LIMIT ?",
                                (user_id, limit)).fetchall()
            return [{"id": r["id"], "profile": json.loads(r["profile_data"]),
                     "results": json.loads(r["results_summary"]), "timestamp": r["timestamp"]} for r in rows]
        finally:
            conn.close()

    # ──────────────────────────────────────────────
    # Saved Jobs (NEW)
    # ──────────────────────────────────────────────

    def save_job(self, user_id: str, job_id: str, title: str = "", company: str = "", apply_link: str = ""):
        """Save a job listing for a user."""
        conn = self._get_conn()
        try:
            conn.execute(
                "INSERT OR REPLACE INTO saved_jobs (user_id, job_id, title, company, apply_link) VALUES (?, ?, ?, ?, ?)",
                (user_id, job_id, title, company, apply_link))
            conn.commit()
        finally:
            conn.close()

    def remove_saved_job(self, user_id: str, job_id: str):
        """Remove a saved job."""
        conn = self._get_conn()
        try:
            conn.execute("DELETE FROM saved_jobs WHERE user_id=? AND job_id=?", (user_id, job_id))
            conn.commit()
        finally:
            conn.close()

    def get_saved_jobs(self, user_id: str) -> list[dict]:
        """Get all saved jobs for a user."""
        conn = self._get_conn()
        try:
            rows = conn.execute("SELECT * FROM saved_jobs WHERE user_id=? ORDER BY saved_at DESC", (user_id,)).fetchall()
            return [dict(r) for r in rows]
        finally:
            conn.close()

    # ──────────────────────────────────────────────
    # Resume Analysis Cache (NEW)
    # ──────────────────────────────────────────────

    def save_resume_analysis(self, user_id: str, analysis_data: dict, filename: str = ""):
        """Save or update resume analysis results."""
        conn = self._get_conn()
        try:
            conn.execute(
                "INSERT INTO resume_analyses (user_id, analysis_data, filename, analyzed_at) VALUES (?, ?, ?, ?) "
                "ON CONFLICT(user_id) DO UPDATE SET analysis_data=?, filename=?, analyzed_at=?",
                (user_id, json.dumps(analysis_data), filename, datetime.now().isoformat(),
                 json.dumps(analysis_data), filename, datetime.now().isoformat()))
            conn.commit()
        finally:
            conn.close()

    def get_resume_analysis(self, user_id: str) -> dict | None:
        """Get cached resume analysis for a user."""
        conn = self._get_conn()
        try:
            row = conn.execute("SELECT * FROM resume_analyses WHERE user_id=?", (user_id,)).fetchone()
            if row:
                return dict(row)
            return None
        finally:
            conn.close()


_db = None
def get_database() -> Database:
    global _db
    if _db is None: _db = Database()
    return _db
