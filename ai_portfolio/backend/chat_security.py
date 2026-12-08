from __future__ import annotations

import hashlib
import json
import os
import re
import secrets
import sqlite3
import time
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from threading import Lock
from uuid import uuid4

from starlette.types import ASGIApp, Message, Receive, Scope, Send

SESSION_COOKIE_NAME = "ai_session"
MAX_HISTORY_MESSAGES = 30
MAX_HISTORY_MESSAGE_LENGTH = 4000
MAX_CACHED_ANSWER_LENGTH = 12000
_SESSION_TOKEN_PATTERN = re.compile(r"^[A-Za-z0-9_-]{40,100}$")


def _positive_env(name: str, default: int, maximum: int | None = None) -> int:
    value = os.getenv(name)
    if value is None:
        return default
    try:
        parsed = int(value)
    except ValueError as error:
        raise ValueError(f"{name} must be a positive integer.") from error
    if parsed <= 0:
        raise ValueError(f"{name} must be a positive integer.")
    if maximum is not None and parsed > maximum:
        raise ValueError(f"{name} must not exceed {maximum}.")
    return parsed


MAX_GROQ_OUTPUT_TOKENS = 65536


def _boolean_env(name: str, default: bool) -> bool:
    value = os.getenv(name)
    if value is None:
        return default
    normalized = value.strip().lower()
    if normalized not in {"true", "false"}:
        raise ValueError(f"{name} must be 'true' or 'false'.")
    return normalized == "true"


@dataclass(frozen=True)
class ChatSecuritySettings:
    requests_per_minute: int = 10
    max_concurrent_per_client: int = 2
    max_concurrent_per_session: int = 2
    max_concurrent_global: int = 8
    daily_request_budget: int = 200
    retention_seconds: int = 7 * 24 * 60 * 60
    request_lease_seconds: int = 10 * 60
    max_completion_tokens: int = 1800
    resume_parse_max_completion_tokens: int = 2048
    upstream_timeout_seconds: int = 120
    session_cookie_max_age: int = 7 * 24 * 60 * 60
    session_cookie_secure: bool = True
    legacy_max_body_bytes: int = 16 * 1024
    stream_max_body_bytes: int = 16 * 1024

    @classmethod
    def from_environment(cls) -> ChatSecuritySettings:
        return cls(
            requests_per_minute=_positive_env("AI_CHAT_REQUESTS_PER_MINUTE", 10),
            max_concurrent_per_client=_positive_env(
                "AI_CHAT_MAX_CONCURRENT_PER_CLIENT", 2
            ),
            max_concurrent_per_session=_positive_env(
                "AI_CHAT_MAX_CONCURRENT_PER_SESSION", 2
            ),
            max_concurrent_global=_positive_env("AI_CHAT_MAX_CONCURRENT_GLOBAL", 8),
            daily_request_budget=_positive_env("AI_CHAT_DAILY_REQUEST_BUDGET", 200),
            retention_seconds=_positive_env(
                "AI_CHAT_RETENTION_SECONDS", 7 * 24 * 60 * 60
            ),
            request_lease_seconds=_positive_env(
                "AI_CHAT_REQUEST_LEASE_SECONDS", 10 * 60
            ),
            max_completion_tokens=_positive_env(
                "AI_CHAT_MAX_COMPLETION_TOKENS", 1800, MAX_GROQ_OUTPUT_TOKENS
            ),
            resume_parse_max_completion_tokens=_positive_env(
                "AI_CHAT_RESUME_PARSE_MAX_COMPLETION_TOKENS",
                2048,
                MAX_GROQ_OUTPUT_TOKENS,
            ),
            upstream_timeout_seconds=_positive_env(
                "AI_CHAT_UPSTREAM_TIMEOUT_SECONDS", 120
            ),
            session_cookie_max_age=_positive_env(
                "AI_CHAT_SESSION_COOKIE_MAX_AGE", 7 * 24 * 60 * 60
            ),
            session_cookie_secure=_boolean_env("AI_CHAT_COOKIE_SECURE", True),
            legacy_max_body_bytes=_positive_env(
                "AI_CHAT_LEGACY_MAX_BODY_BYTES", 16 * 1024
            ),
            stream_max_body_bytes=_positive_env(
                "AI_CHAT_STREAM_MAX_BODY_BYTES", 16 * 1024
            ),
        )


class ChatRequestDenied(Exception):
    def __init__(self, status_code: int, detail: str) -> None:
        super().__init__(detail)
        self.status_code = status_code
        self.detail = detail


@dataclass(frozen=True)
class RequestLease:
    request_id: str


class ChatSecurityStore:
    def __init__(
        self,
        database_path: str | Path,
        settings: ChatSecuritySettings | None = None,
        clock=time.time,
    ) -> None:
        self.database_path = Path(database_path)
        self.settings = settings or ChatSecuritySettings()
        self._clock = clock
        self._initialization_lock = Lock()
        self._initialized = False

    def _connect(self) -> sqlite3.Connection:
        connection = sqlite3.connect(str(self.database_path), timeout=10)
        connection.row_factory = sqlite3.Row
        connection.execute("PRAGMA foreign_keys = ON")
        connection.execute("PRAGMA busy_timeout = 10000")
        return connection

    def _ensure_schema(self) -> None:
        with self._initialization_lock:
            if self._initialized:
                return
            self.database_path.parent.mkdir(parents=True, exist_ok=True)
            connection = self._connect()
            try:
                connection.execute("PRAGMA journal_mode = WAL")
                connection.executescript(
                    """
                    CREATE TABLE IF NOT EXISTS sessions (
                        session_id TEXT PRIMARY KEY,
                        created_at REAL NOT NULL,
                        last_seen_at REAL NOT NULL
                    );
                    CREATE TABLE IF NOT EXISTS conversations (
                        session_id TEXT NOT NULL,
                        conversation_id TEXT NOT NULL,
                        updated_at REAL NOT NULL,
                        PRIMARY KEY (session_id, conversation_id),
                        FOREIGN KEY (session_id) REFERENCES sessions(session_id)
                            ON DELETE CASCADE
                    );
                    CREATE TABLE IF NOT EXISTS completed_turns (
                        session_id TEXT NOT NULL,
                        conversation_id TEXT NOT NULL,
                        message_id TEXT NOT NULL,
                        question TEXT NOT NULL,
                        answer TEXT NOT NULL,
                        created_at REAL NOT NULL,
                        PRIMARY KEY (session_id, conversation_id, message_id),
                        FOREIGN KEY (session_id, conversation_id)
                            REFERENCES conversations(session_id, conversation_id)
                            ON DELETE CASCADE
                    );
                    CREATE TABLE IF NOT EXISTS request_history_snapshots (
                        session_id TEXT NOT NULL,
                        conversation_id TEXT NOT NULL,
                        message_id TEXT NOT NULL,
                        question TEXT NOT NULL,
                        history_json TEXT NOT NULL,
                        created_at REAL NOT NULL,
                        PRIMARY KEY (session_id, conversation_id, message_id),
                        FOREIGN KEY (session_id, conversation_id)
                            REFERENCES conversations(session_id, conversation_id)
                            ON DELETE CASCADE
                    );
                    CREATE TABLE IF NOT EXISTS request_events (
                        event_id INTEGER PRIMARY KEY AUTOINCREMENT,
                        client_key TEXT NOT NULL,
                        session_id TEXT NOT NULL,
                        created_at REAL NOT NULL
                    );
                    CREATE INDEX IF NOT EXISTS request_events_client_time
                        ON request_events(client_key, created_at);
                    CREATE INDEX IF NOT EXISTS request_events_session_time
                        ON request_events(session_id, created_at);
                    CREATE TABLE IF NOT EXISTS active_requests (
                        request_id TEXT PRIMARY KEY,
                        client_key TEXT NOT NULL,
                        session_id TEXT NOT NULL,
                        conversation_id TEXT NOT NULL,
                        started_at REAL NOT NULL,
                        expires_at REAL NOT NULL
                    );
                    CREATE INDEX IF NOT EXISTS active_requests_client
                        ON active_requests(client_key, expires_at);
                    CREATE INDEX IF NOT EXISTS active_requests_session
                        ON active_requests(session_id, expires_at);
                    CREATE TABLE IF NOT EXISTS daily_usage (
                        utc_day TEXT PRIMARY KEY,
                        request_count INTEGER NOT NULL
                    );
                    """
                )
                connection.commit()
                self._initialized = True
            finally:
                connection.close()

    @staticmethod
    def _session_digest(token: str) -> str:
        return hashlib.sha256(token.encode("ascii")).hexdigest()

    def resolve_session(self, cookie_token: str | None) -> tuple[str, str, bool]:
        self._ensure_schema()
        now = self._clock()
        if cookie_token and _SESSION_TOKEN_PATTERN.fullmatch(cookie_token):
            session_id = self._session_digest(cookie_token)
            connection = self._connect()
            try:
                row = connection.execute(
                    "SELECT last_seen_at FROM sessions WHERE session_id = ?",
                    (session_id,),
                ).fetchone()
            finally:
                connection.close()
            if row and row["last_seen_at"] >= now - self.settings.retention_seconds:
                return session_id, cookie_token, False

        token = secrets.token_urlsafe(32)
        session_id = self._session_digest(token)
        connection = self._connect()
        try:
            connection.execute(
                """
                INSERT OR IGNORE INTO sessions(session_id, created_at, last_seen_at)
                VALUES (?, ?, ?)
                """,
                (session_id, now, now),
            )
            connection.commit()
        finally:
            connection.close()
        return session_id, token, True

    @staticmethod
    def fingerprint_client(client_address: str) -> str:
        return hashlib.sha256(client_address.encode("utf-8")).hexdigest()

    def reserve_request(
        self,
        session_id: str,
        client_key: str,
        conversation_id: str,
    ) -> RequestLease:
        """Reserve an admitted request; this budget is not an upstream cost meter.

        Rate events count all attempts, including denied attempts. The daily
        budget counts requests admitted here, even if they later fail or replay
        a cached answer.
        """
        self._ensure_schema()
        now = self._clock()
        cutoff = now - 60
        utc_day = datetime.fromtimestamp(now, timezone.utc).date().isoformat()
        request_id = str(uuid4())
        denial: ChatRequestDenied | None = None
        connection = self._connect()
        try:
            connection.execute("BEGIN IMMEDIATE")
            connection.execute(
                "DELETE FROM request_events WHERE created_at < ?", (cutoff,)
            )
            connection.execute(
                "DELETE FROM active_requests WHERE expires_at <= ?", (now,)
            )
            connection.execute(
                "DELETE FROM sessions WHERE last_seen_at < ?",
                (now - self.settings.retention_seconds,),
            )
            connection.execute(
                "INSERT OR IGNORE INTO sessions(session_id, created_at, last_seen_at) "
                "VALUES (?, ?, ?)",
                (session_id, now, now),
            )
            connection.execute(
                "UPDATE sessions SET last_seen_at = ? WHERE session_id = ?",
                (now, session_id),
            )

            recent_client_requests = connection.execute(
                "SELECT COUNT(*) FROM request_events "
                "WHERE client_key = ? AND created_at >= ?",
                (client_key, cutoff),
            ).fetchone()[0]
            recent_session_requests = connection.execute(
                "SELECT COUNT(*) FROM request_events "
                "WHERE session_id = ? AND created_at >= ?",
                (session_id, cutoff),
            ).fetchone()[0]
            connection.execute(
                "INSERT INTO request_events(client_key, session_id, created_at) "
                "VALUES (?, ?, ?)",
                (client_key, session_id, now),
            )

            daily_count = connection.execute(
                "SELECT request_count FROM daily_usage WHERE utc_day = ?",
                (utc_day,),
            ).fetchone()
            global_active = connection.execute(
                "SELECT COUNT(*) FROM active_requests WHERE expires_at > ?",
                (now,),
            ).fetchone()[0]
            client_active = connection.execute(
                "SELECT COUNT(*) FROM active_requests "
                "WHERE client_key = ? AND expires_at > ?",
                (client_key, now),
            ).fetchone()[0]
            session_active = connection.execute(
                "SELECT COUNT(*) FROM active_requests "
                "WHERE session_id = ? AND expires_at > ?",
                (session_id, now),
            ).fetchone()[0]
            same_conversation_active = connection.execute(
                "SELECT COUNT(*) FROM active_requests "
                "WHERE session_id = ? AND conversation_id = ? AND expires_at > ?",
                (session_id, conversation_id, now),
            ).fetchone()[0]

            if (
                recent_client_requests >= self.settings.requests_per_minute
                or recent_session_requests >= self.settings.requests_per_minute
            ):
                denial = ChatRequestDenied(429, "Chat request rate limit exceeded.")
            elif daily_count and daily_count["request_count"] >= self.settings.daily_request_budget:
                denial = ChatRequestDenied(429, "The daily chat request budget is exhausted.")
            elif same_conversation_active:
                denial = ChatRequestDenied(
                    409, "A request is already active for this conversation."
                )
            elif (
                client_active >= self.settings.max_concurrent_per_client
                or session_active >= self.settings.max_concurrent_per_session
                or global_active >= self.settings.max_concurrent_global
            ):
                denial = ChatRequestDenied(
                    429, "The assistant is busy. Please try again shortly."
                )
            else:
                connection.execute(
                    """
                    INSERT INTO daily_usage(utc_day, request_count) VALUES (?, 1)
                    ON CONFLICT(utc_day) DO UPDATE
                    SET request_count = request_count + 1
                    """,
                    (utc_day,),
                )
                connection.execute(
                    """
                    INSERT INTO active_requests(
                        request_id, client_key, session_id, conversation_id,
                        started_at, expires_at
                    ) VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (
                        request_id,
                        client_key,
                        session_id,
                        conversation_id,
                        now,
                        now + self.settings.request_lease_seconds,
                    ),
                )
            connection.commit()
        except Exception:
            connection.rollback()
            raise
        finally:
            connection.close()

        if denial:
            raise denial
        return RequestLease(request_id)

    def release_request(self, lease: RequestLease) -> None:
        self._ensure_schema()
        connection = self._connect()
        try:
            connection.execute(
                "DELETE FROM active_requests WHERE request_id = ?",
                (lease.request_id,),
            )
            connection.commit()
        finally:
            connection.close()

    def get_or_create_history_snapshot(
        self,
        session_id: str,
        conversation_id: str,
        message_id: str,
        question: str,
    ) -> list[tuple[str, str]]:
        self._ensure_schema()
        now = self._clock()
        connection = self._connect()
        try:
            connection.execute("BEGIN IMMEDIATE")
            connection.execute(
                """
                INSERT OR IGNORE INTO conversations(session_id, conversation_id, updated_at)
                VALUES (?, ?, ?)
                """,
                (session_id, conversation_id, now),
            )
            row = connection.execute(
                """
                SELECT question, history_json FROM request_history_snapshots
                WHERE session_id = ? AND conversation_id = ? AND message_id = ?
                """,
                (session_id, conversation_id, message_id),
            ).fetchone()
            if row:
                if row["question"] != question:
                    raise ChatRequestDenied(
                        409,
                        "The message identifier has already been used.",
                    )
                try:
                    decoded = json.loads(row["history_json"])
                except (TypeError, json.JSONDecodeError):
                    decoded = None
                if isinstance(decoded, list) and len(decoded) <= MAX_HISTORY_MESSAGES:
                    history = [
                        (item["role"], item["content"])
                        for item in decoded
                        if isinstance(item, dict)
                        and item.get("role") in ("user", "assistant")
                        and isinstance(item.get("content"), str)
                        and 0 < len(item["content"]) <= MAX_HISTORY_MESSAGE_LENGTH
                    ]
                    if len(history) == len(decoded):
                        connection.commit()
                        return history

            rows = connection.execute(
                """
                SELECT question, answer FROM completed_turns
                WHERE session_id = ? AND conversation_id = ?
                ORDER BY created_at DESC LIMIT ?
                """,
                (session_id, conversation_id, MAX_HISTORY_MESSAGES // 2),
            ).fetchall()
            history: list[tuple[str, str]] = []
            for row in reversed(rows):
                history.append(
                    ("user", row["question"][:MAX_HISTORY_MESSAGE_LENGTH])
                )
                answer = row["answer"][:MAX_HISTORY_MESSAGE_LENGTH]
                if answer.strip():
                    history.append(("assistant", answer))
            history = history[-MAX_HISTORY_MESSAGES:]
            encoded = json.dumps(
                [{"role": role, "content": content} for role, content in history],
                ensure_ascii=False,
            )
            connection.execute(
                """
                INSERT INTO request_history_snapshots(
                    session_id, conversation_id, message_id, question, history_json, created_at
                ) VALUES (?, ?, ?, ?, ?, ?)
                ON CONFLICT(session_id, conversation_id, message_id) DO UPDATE SET
                    question = excluded.question,
                    history_json = excluded.history_json,
                    created_at = excluded.created_at
                """,
                (session_id, conversation_id, message_id, question, encoded, now),
            )
            connection.execute(
                "DELETE FROM request_history_snapshots WHERE created_at < ?",
                (now - self.settings.retention_seconds,),
            )
            connection.commit()
            return history
        except Exception:
            connection.rollback()
            raise
        finally:
            connection.close()

    def get_completed_turn(
        self,
        session_id: str,
        conversation_id: str,
        message_id: str | None,
    ) -> tuple[str, str] | None:
        if not message_id:
            return None
        self._ensure_schema()
        connection = self._connect()
        try:
            row = connection.execute(
                """
                SELECT question, answer FROM completed_turns
                WHERE session_id = ? AND conversation_id = ? AND message_id = ?
                """,
                (session_id, conversation_id, message_id),
            ).fetchone()
            return (
                (row["question"], row["answer"])
                if row
                else None
            )
        finally:
            connection.close()

    def save_completed_turn(
        self,
        session_id: str,
        conversation_id: str,
        message_id: str | None,
        question: str,
        answer: str,
    ) -> None:
        self._ensure_schema()
        now = self._clock()
        connection = self._connect()
        try:
            connection.execute("BEGIN IMMEDIATE")
            turn_created_at = now
            if message_id:
                cached = connection.execute(
                    """
                    SELECT 1 FROM completed_turns
                    WHERE session_id = ? AND conversation_id = ? AND message_id = ?
                    """,
                    (session_id, conversation_id, message_id),
                ).fetchone()
                if cached:
                    connection.commit()
                    return
                snapshot = connection.execute(
                    """
                    SELECT created_at FROM request_history_snapshots
                    WHERE session_id = ? AND conversation_id = ? AND message_id = ?
                    """,
                    (session_id, conversation_id, message_id),
                ).fetchone()
                if snapshot:
                    turn_created_at = snapshot["created_at"]
            connection.execute(
                "INSERT OR IGNORE INTO sessions(session_id, created_at, last_seen_at) "
                "VALUES (?, ?, ?)",
                (session_id, now, now),
            )
            connection.execute(
                """
                INSERT INTO conversations(session_id, conversation_id, updated_at)
                VALUES (?, ?, ?)
                ON CONFLICT(session_id, conversation_id) DO UPDATE
                SET updated_at = excluded.updated_at
                """,
                (session_id, conversation_id, now),
            )
            if message_id:
                connection.execute(
                    """
                    INSERT INTO completed_turns(
                        session_id, conversation_id, message_id, question, answer,
                        created_at
                    ) VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (
                        session_id,
                        conversation_id,
                        message_id,
                        question[:MAX_HISTORY_MESSAGE_LENGTH],
                        answer[:MAX_CACHED_ANSWER_LENGTH],
                        turn_created_at,
                    ),
                )
                connection.execute(
                    """
                    DELETE FROM request_history_snapshots
                    WHERE session_id = ? AND conversation_id = ? AND message_id = ?
                    """,
                    (session_id, conversation_id, message_id),
                )
            old_conversations = connection.execute(
                """
                SELECT conversation_id FROM conversations
                WHERE session_id = ?
                ORDER BY updated_at DESC LIMIT -1 OFFSET 30
                """,
                (session_id,),
            ).fetchall()
            for row in old_conversations:
                connection.execute(
                    "DELETE FROM conversations WHERE session_id = ? AND conversation_id = ?",
                    (session_id, row["conversation_id"]),
                )
            connection.commit()
        except Exception:
            connection.rollback()
            raise
        finally:
            connection.close()


class ChatRequestSizeLimitMiddleware:
    def __init__(
        self,
        app: ASGIApp,
        body_limits: dict[str, int],
    ) -> None:
        self.app = app
        self.body_limits = body_limits

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http" or scope["method"] != "POST":
            await self.app(scope, receive, send)
            return

        body_limit = self.body_limits.get(scope["path"])
        if body_limit is None:
            await self.app(scope, receive, send)
            return

        content_length = next(
            (
                value
                for name, value in scope.get("headers", [])
                if name.lower() == b"content-length"
            ),
            None,
        )
        if content_length:
            try:
                if int(content_length) > body_limit:
                    await self._reject(send)
                    return
            except ValueError:
                pass

        body = bytearray()
        while True:
            message = await receive()
            if message["type"] == "http.disconnect":
                return
            if message["type"] != "http.request":
                continue
            chunk = message.get("body", b"")
            if len(body) + len(chunk) > body_limit:
                await self._reject(send)
                return
            body.extend(chunk)
            if not message.get("more_body", False):
                break

        sent_body = False

        async def replay_receive() -> Message:
            nonlocal sent_body
            if not sent_body:
                sent_body = True
                return {"type": "http.request", "body": bytes(body), "more_body": False}
            return await receive()

        await self.app(scope, replay_receive, send)

    @staticmethod
    async def _reject(send: Send) -> None:
        body = b'{"detail":"Request body is too large."}'
        await send(
            {
                "type": "http.response.start",
                "status": 413,
                "headers": [
                    (b"content-type", b"application/json"),
                    (b"content-length", str(len(body)).encode("ascii")),
                ],
            }
        )
        await send({"type": "http.response.body", "body": body})
