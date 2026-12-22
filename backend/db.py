from __future__ import annotations

import json
import re
import sqlite3
import threading
import time
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any

from backend.models import DocumentItem, SavedView, Snippet, Space
from backend.presets import DEFAULT_DOCUMENTS, DEFAULT_SNIPPETS, DEFAULT_SPACES

HISTORY_DAYS = 30
BACKUP_KEEP = 14


def normalize_code(value: str) -> str:
    return re.sub(r"[^0-9a-zа-яё]+", "", (value or "").lower())


def build_norm_index(doc: DocumentItem) -> str:
    tokens = [doc.title, doc.date]
    for v in doc.fields.values():
        if isinstance(v, list):
            tokens.extend(str(x) for x in v)
        elif v is not None:
            tokens.append(str(v))
    return " ".join(normalize_code(t) for t in tokens if t)


def build_fields_text(fields: dict[str, Any]) -> str:
    parts: list[str] = []
    for v in fields.values():
        if isinstance(v, list):
            parts.extend(str(x) for x in v)
        elif v is not None:
            parts.append(str(v))
    return " ".join(parts)


class Database:
    def __init__(self, db_path: Path, backup_dir: Path | None = None) -> None:
        self.db_path = db_path
        self.backup_dir = backup_dir
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self.init_db()

    def connect(self) -> sqlite3.Connection:
        con = sqlite3.connect(self.db_path)
        con.row_factory = sqlite3.Row
        con.execute("PRAGMA foreign_keys = ON")
        return con

    def init_db(self) -> None:
        con = self.connect()
        try:
            with con:
                con.execute("""
                    CREATE TABLE IF NOT EXISTS spaces (
                        id       TEXT PRIMARY KEY,
                        name_ru  TEXT NOT NULL,
                        name_en  TEXT NOT NULL,
                        icon     TEXT NOT NULL DEFAULT '📄',
                        fields   TEXT NOT NULL DEFAULT '[]',
                        statuses TEXT NOT NULL DEFAULT '{}'
                    )
                """)
                con.execute("""
                    CREATE TABLE IF NOT EXISTS documents (
                        id          TEXT PRIMARY KEY,
                        space_id    TEXT NOT NULL,
                        title       TEXT NOT NULL,
                        date        TEXT NOT NULL DEFAULT '',
                        status      TEXT NOT NULL DEFAULT 'wait',
                        fields      TEXT NOT NULL DEFAULT '{}',
                        fields_text TEXT NOT NULL DEFAULT '',
                        norm_index  TEXT NOT NULL DEFAULT '',
                        notes       TEXT NOT NULL DEFAULT '',
                        body        TEXT NOT NULL DEFAULT '',
                        updated_at  TEXT NOT NULL DEFAULT ''
                    )
                """)
                con.execute("CREATE INDEX IF NOT EXISTS idx_docs_space ON documents(space_id)")
                con.execute("""
                    CREATE VIRTUAL TABLE IF NOT EXISTS documents_fts USING fts5(
                        doc_id UNINDEXED,
                        title,
                        fields_text,
                        notes,
                        body,
                        tokenize='unicode61'
                    )
                """)
                con.execute("""
                    CREATE TABLE IF NOT EXISTS history (
                        hid        INTEGER PRIMARY KEY AUTOINCREMENT,
                        doc_id     TEXT NOT NULL,
                        space_id   TEXT NOT NULL,
                        saved_at   TEXT NOT NULL,
                        action     TEXT NOT NULL,
                        data       TEXT NOT NULL
                    )
                """)
                con.execute("CREATE INDEX IF NOT EXISTS idx_hist_doc ON history(doc_id)")
                con.execute("""
                    CREATE TABLE IF NOT EXISTS saved_views (
                        id       TEXT PRIMARY KEY,
                        space_id TEXT NOT NULL,
                        name     TEXT NOT NULL,
                        filters  TEXT NOT NULL DEFAULT '{}'
                    )
                """)
                con.execute("""
                    CREATE TABLE IF NOT EXISTS snippets (
                        id       TEXT PRIMARY KEY,
                        space_id TEXT NOT NULL,
                        title    TEXT NOT NULL,
                        shortcut TEXT NOT NULL DEFAULT '',
                        body     TEXT NOT NULL DEFAULT ''
                    )
                """)
                con.execute("""
                    CREATE TABLE IF NOT EXISTS attachments (
                        id          TEXT PRIMARY KEY,
                        doc_id      TEXT NOT NULL,
                        name        TEXT NOT NULL,
                        mime        TEXT NOT NULL DEFAULT 'application/octet-stream',
                        size        INTEGER NOT NULL DEFAULT 0,
                        stored_path TEXT NOT NULL,
                        created_at  TEXT NOT NULL
                    )
                """)
                con.execute("CREATE INDEX IF NOT EXISTS idx_att_doc ON attachments(doc_id)")

                # Cleanup expired history
                cutoff = (datetime.now() - timedelta(days=HISTORY_DAYS)).isoformat(timespec="seconds")
                con.execute("DELETE FROM history WHERE saved_at < ?", (cutoff,))

                # Seed default spaces/docs/snippets if empty
                count = con.execute("SELECT COUNT(*) FROM spaces").fetchone()[0]
                if count == 0:
                    for sp in DEFAULT_SPACES:
                        self._upsert_space_in_tx(con, sp)
                    for doc in DEFAULT_DOCUMENTS:
                        self._insert_doc_in_tx(con, doc)
                    for sn in DEFAULT_SNIPPETS:
                        con.execute(
                            "INSERT OR REPLACE INTO snippets (id, space_id, title, shortcut, body) VALUES (?, ?, ?, ?, ?)",
                            (sn.id, sn.space_id, sn.title, sn.shortcut, sn.body),
                        )
        finally:
            con.close()

    def _upsert_space_in_tx(self, con: sqlite3.Connection, sp: Space) -> None:
        con.execute(
            """
            INSERT INTO spaces (id, name_ru, name_en, icon, fields, statuses)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                name_ru=excluded.name_ru,
                name_en=excluded.name_en,
                icon=excluded.icon,
                fields=excluded.fields,
                statuses=excluded.statuses
            """,
            (
                sp.id,
                sp.name_ru,
                sp.name_en,
                sp.icon,
                json.dumps([f.model_dump() for f in sp.fields], ensure_ascii=False),
                json.dumps(sp.statuses.model_dump(), ensure_ascii=False),
            ),
        )

    def _insert_doc_in_tx(self, con: sqlite3.Connection, doc: DocumentItem) -> None:
        now = doc.updated_at or datetime.now().isoformat(timespec="seconds")
        fields_text = build_fields_text(doc.fields)
        norm_index = build_norm_index(doc)
        con.execute(
            """
            INSERT INTO documents (id, space_id, title, date, status, fields, fields_text, norm_index, notes, body, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                doc.id,
                doc.space_id,
                doc.title,
                doc.date,
                doc.status,
                json.dumps(doc.fields, ensure_ascii=False),
                fields_text,
                norm_index,
                doc.notes,
                doc.body,
                now,
            ),
        )
        con.execute("DELETE FROM documents_fts WHERE doc_id = ?", (doc.id,))
        con.execute(
            "INSERT INTO documents_fts (doc_id, title, fields_text, notes, body) VALUES (?, ?, ?, ?, ?)",
            (doc.id, doc.title, fields_text, doc.notes, doc.body),
        )

    def _row_to_space(self, row: sqlite3.Row) -> dict[str, Any]:
        return {
            "id": row["id"],
            "name_ru": row["name_ru"],
            "name_en": row["name_en"],
            "icon": row["icon"],
            "fields": json.loads(row["fields"] or "[]"),
            "statuses": json.loads(row["statuses"] or "{}"),
        }

    def _row_to_doc(self, row: sqlite3.Row) -> dict[str, Any]:
        return {
            "id": row["id"],
            "space_id": row["space_id"],
            "title": row["title"],
            "date": row["date"],
            "status": row["status"],
            "fields": json.loads(row["fields"] or "{}"),
            "notes": row["notes"],
            "body": row["body"],
            "updated_at": row["updated_at"],
        }

    # --- Spaces ---
    def list_spaces(self) -> list[dict[str, Any]]:
        con = self.connect()
        try:
            rows = con.execute("SELECT * FROM spaces ORDER BY rowid ASC").fetchall()
            return [self._row_to_space(r) for r in rows]
        finally:
            con.close()

    def save_space(self, sp: Space) -> dict[str, Any]:
        con = self.connect()
        try:
            with con:
                self._upsert_space_in_tx(con, sp)
            return sp.model_dump()
        finally:
            con.close()

    def delete_space(self, space_id: str) -> bool:
        con = self.connect()
        try:
            with con:
                cur = con.execute("DELETE FROM spaces WHERE id = ?", (space_id,))
                con.execute("DELETE FROM documents_fts WHERE doc_id IN (SELECT id FROM documents WHERE space_id = ?)", (space_id,))
                con.execute("DELETE FROM documents WHERE space_id = ?", (space_id,))
                con.execute("DELETE FROM saved_views WHERE space_id = ?", (space_id,))
                con.execute("DELETE FROM snippets WHERE space_id = ?", (space_id,))
            return cur.rowcount > 0
        finally:
            con.close()

    # --- Documents & FTS5 search ---
    def list_documents(
        self,
        space_id: str | None = None,
        q: str = "",
        num: str = "",
        status: str = "",
    ) -> list[dict[str, Any]]:
        con = self.connect()
        try:
            clauses: list[str] = []
            params: list[Any] = []
            if space_id:
                clauses.append("d.space_id = ?")
                params.append(space_id)
            if status:
                clauses.append("d.status = ?")
                params.append(status)
            if num.strip():
                norm_q = normalize_code(num)
                if norm_q:
                    clauses.append("d.norm_index LIKE ?")
                    params.append(f"%{norm_q}%")

            q_clean = q.strip()
            if q_clean:
                tokens = [re.sub(r'["\'*]', "", tok) for tok in q_clean.split() if tok.strip()]
                fts_expr = " AND ".join(f'"{t}"*' for t in tokens if t)
                if fts_expr:
                    where = (" AND " + " AND ".join(clauses)) if clauses else ""
                    sql = f"""
                        SELECT d.* FROM documents d
                        JOIN documents_fts f ON f.doc_id = d.id
                        WHERE documents_fts MATCH ? {where}
                        ORDER BY bm25(documents_fts), d.date DESC
                    """
                    rows = con.execute(sql, [fts_expr, *params]).fetchall()
                    return [self._row_to_doc(r) for r in rows]

            where = ("WHERE " + " AND ".join(clauses)) if clauses else ""
            rows = con.execute(f"SELECT d.* FROM documents d {where} ORDER BY d.date DESC, d.updated_at DESC", params).fetchall()
            return [self._row_to_doc(r) for r in rows]
        finally:
            con.close()

    def _save_history_in_tx(self, con: sqlite3.Connection, doc_id: str, action: str) -> bool:
        row = con.execute("SELECT * FROM documents WHERE id = ?", (doc_id,)).fetchone()
        if row is None:
            return False
        item = self._row_to_doc(row)
        con.execute(
            "INSERT INTO history (doc_id, space_id, saved_at, action, data) VALUES (?, ?, ?, ?, ?)",
            (doc_id, item["space_id"], datetime.now().isoformat(timespec="seconds"), action, json.dumps(item, ensure_ascii=False)),
        )
        return True

    def create_document(self, doc: DocumentItem) -> dict[str, Any]:
        con = self.connect()
        try:
            doc.updated_at = datetime.now().isoformat(timespec="seconds")
            with con:
                self._insert_doc_in_tx(con, doc)
            return doc.model_dump()
        finally:
            con.close()

    def update_document(self, doc_id: str, doc: DocumentItem) -> dict[str, Any] | None:
        con = self.connect()
        try:
            doc.updated_at = datetime.now().isoformat(timespec="seconds")
            fields_text = build_fields_text(doc.fields)
            norm_index = build_norm_index(doc)
            with con:
                self._save_history_in_tx(con, doc_id, "edit")
                cur = con.execute(
                    """
                    UPDATE documents
                    SET space_id=?, title=?, date=?, status=?, fields=?, fields_text=?, norm_index=?, notes=?, body=?, updated_at=?
                    WHERE id=?
                    """,
                    (
                        doc.space_id,
                        doc.title,
                        doc.date,
                        doc.status,
                        json.dumps(doc.fields, ensure_ascii=False),
                        fields_text,
                        norm_index,
                        doc.notes,
                        doc.body,
                        doc.updated_at,
                        doc_id,
                    ),
                )
                if cur.rowcount == 0:
                    return None
                con.execute("DELETE FROM documents_fts WHERE doc_id = ?", (doc_id,))
                con.execute(
                    "INSERT INTO documents_fts (doc_id, title, fields_text, notes, body) VALUES (?, ?, ?, ?, ?)",
                    (doc_id, doc.title, fields_text, doc.notes, doc.body),
                )
            return doc.model_dump()
        finally:
            con.close()

    def delete_document(self, doc_id: str) -> bool:
        con = self.connect()
        try:
            with con:
                self._save_history_in_tx(con, doc_id, "delete")
                cur = con.execute("DELETE FROM documents WHERE id = ?", (doc_id,))
                con.execute("DELETE FROM documents_fts WHERE doc_id = ?", (doc_id,))
            return cur.rowcount > 0
        finally:
            con.close()

    # --- History & Trash ---
    def get_history(self, doc_id: str) -> list[dict[str, Any]]:
        con = self.connect()
        try:
            rows = con.execute("SELECT * FROM history WHERE doc_id = ? ORDER BY hid DESC", (doc_id,)).fetchall()
            return [
                {"hid": r["hid"], "saved_at": r["saved_at"], "action": r["action"], "version": json.loads(r["data"])}
                for r in rows
            ]
        finally:
            con.close()

    def get_trash(self, space_id: str | None = None) -> list[dict[str, Any]]:
        con = self.connect()
        try:
            extra = "AND h.space_id = ?" if space_id else ""
            params = [space_id] if space_id else []
            rows = con.execute(
                f"""
                SELECT * FROM history h
                WHERE h.action = 'delete'
                  AND h.hid = (SELECT MAX(hid) FROM history WHERE doc_id = h.doc_id)
                  AND h.doc_id NOT IN (SELECT id FROM documents)
                  {extra}
                ORDER BY h.hid DESC
                """,
                params,
            ).fetchall()
            return [
                {"hid": r["hid"], "saved_at": r["saved_at"], "action": r["action"], "version": json.loads(r["data"])}
                for r in rows
            ]
        finally:
            con.close()

    def restore_history(self, hid: int) -> dict[str, Any] | None:
        con = self.connect()
        try:
            row = con.execute("SELECT * FROM history WHERE hid = ?", (hid,)).fetchone()
            if row is None:
                return None
            doc = DocumentItem(**json.loads(row["data"]))
            doc.updated_at = datetime.now().isoformat(timespec="seconds")
            fields_text = build_fields_text(doc.fields)
            norm_index = build_norm_index(doc)
            with con:
                if self._save_history_in_tx(con, doc.id, "restore"):
                    con.execute(
                        """
                        UPDATE documents
                        SET space_id=?, title=?, date=?, status=?, fields=?, fields_text=?, norm_index=?, notes=?, body=?, updated_at=?
                        WHERE id=?
                        """,
                        (
                            doc.space_id, doc.title, doc.date, doc.status,
                            json.dumps(doc.fields, ensure_ascii=False), fields_text, norm_index,
                            doc.notes, doc.body, doc.updated_at, doc.id,
                        ),
                    )
                    con.execute("DELETE FROM documents_fts WHERE doc_id = ?", (doc.id,))
                    con.execute(
                        "INSERT INTO documents_fts (doc_id, title, fields_text, notes, body) VALUES (?, ?, ?, ?, ?)",
                        (doc.id, doc.title, fields_text, doc.notes, doc.body),
                    )
                else:
                    self._insert_doc_in_tx(con, doc)
            return doc.model_dump()
        finally:
            con.close()

    # --- Saved Views ---
    def list_views(self, space_id: str | None = None) -> list[dict[str, Any]]:
        con = self.connect()
        try:
            if space_id:
                rows = con.execute("SELECT * FROM saved_views WHERE space_id = ? ORDER BY rowid ASC", (space_id,)).fetchall()
            else:
                rows = con.execute("SELECT * FROM saved_views ORDER BY rowid ASC").fetchall()
            return [{"id": r["id"], "space_id": r["space_id"], "name": r["name"], "filters": json.loads(r["filters"] or "{}")} for r in rows]
        finally:
            con.close()

    def save_view(self, view: SavedView) -> dict[str, Any]:
        con = self.connect()
        try:
            with con:
                con.execute(
                    "INSERT OR REPLACE INTO saved_views (id, space_id, name, filters) VALUES (?, ?, ?, ?)",
                    (view.id, view.space_id, view.name, json.dumps(view.filters, ensure_ascii=False)),
                )
            return view.model_dump()
        finally:
            con.close()

    def delete_view(self, view_id: str) -> bool:
        con = self.connect()
        try:
            with con:
                cur = con.execute("DELETE FROM saved_views WHERE id = ?", (view_id,))
            return cur.rowcount > 0
        finally:
            con.close()

    # --- Snippets ---
    def list_snippets(self, space_id: str | None = None) -> list[dict[str, Any]]:
        con = self.connect()
        try:
            if space_id:
                rows = con.execute("SELECT * FROM snippets WHERE space_id = ? ORDER BY rowid ASC", (space_id,)).fetchall()
            else:
                rows = con.execute("SELECT * FROM snippets ORDER BY rowid ASC").fetchall()
            return [dict(r) for r in rows]
        finally:
            con.close()

    def save_snippet(self, sn: Snippet) -> dict[str, Any]:
        con = self.connect()
        try:
            with con:
                con.execute(
                    "INSERT OR REPLACE INTO snippets (id, space_id, title, shortcut, body) VALUES (?, ?, ?, ?, ?)",
                    (sn.id, sn.space_id, sn.title, sn.shortcut, sn.body),
                )
            return sn.model_dump()
        finally:
            con.close()

    def delete_snippet(self, snippet_id: str) -> bool:
        con = self.connect()
        try:
            with con:
                cur = con.execute("DELETE FROM snippets WHERE id = ?", (snippet_id,))
            return cur.rowcount > 0
        finally:
            con.close()

    # --- Attachments ---
    def list_attachments(self, doc_id: str) -> list[dict[str, Any]]:
        con = self.connect()
        try:
            rows = con.execute(
                "SELECT id, doc_id, name, mime, size, created_at FROM attachments WHERE doc_id = ? ORDER BY created_at DESC",
                (doc_id,),
            ).fetchall()
            return [dict(r) for r in rows]
        finally:
            con.close()

    def add_attachment(
        self, att_id: str, doc_id: str, name: str, mime: str, size: int, stored_path: str
    ) -> dict[str, Any]:
        created_at = datetime.now().isoformat(timespec="seconds")
        con = self.connect()
        try:
            with con:
                con.execute(
                    "INSERT INTO attachments (id, doc_id, name, mime, size, stored_path, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    (att_id, doc_id, name, mime, size, stored_path, created_at),
                )
            return {
                "id": att_id,
                "doc_id": doc_id,
                "name": name,
                "mime": mime,
                "size": size,
                "created_at": created_at,
            }
        finally:
            con.close()

    def get_attachment(self, att_id: str) -> dict[str, Any] | None:
        con = self.connect()
        try:
            row = con.execute("SELECT * FROM attachments WHERE id = ?", (att_id,)).fetchone()
            return dict(row) if row else None
        finally:
            con.close()

    def delete_attachment(self, att_id: str) -> dict[str, Any] | None:
        con = self.connect()
        try:
            row = con.execute("SELECT * FROM attachments WHERE id = ?", (att_id,)).fetchone()
            if row is None:
                return None
            with con:
                con.execute("DELETE FROM attachments WHERE id = ?", (att_id,))
            return dict(row)
        finally:
            con.close()

    # --- Backups ---
    def backup_now(self) -> Path | None:
        if not self.backup_dir or not self.db_path.exists():
            return None
        self.backup_dir.mkdir(parents=True, exist_ok=True)
        target = self.backup_dir / f"docvault-{datetime.now():%Y-%m-%d}.db"
        if not target.exists():
            src, dst = sqlite3.connect(self.db_path), sqlite3.connect(target)
            with dst:
                src.backup(dst)
            src.close()
            dst.close()
        copies = sorted(self.backup_dir.glob("docvault-*.db"))
        for old in copies[:-BACKUP_KEEP]:
            old.unlink(missing_ok=True)
        return target

    def start_backup_thread(self) -> None:
        def _loop() -> None:
            while True:
                try:
                    self.backup_now()
                except Exception as exc:
                    print("Backup failed:", exc)
                time.sleep(3600)

        threading.Thread(target=_loop, daemon=True).start()
