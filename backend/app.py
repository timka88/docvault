from __future__ import annotations

import base64
import io
import os
import re
import sqlite3
import subprocess
import sys
import uuid
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from backend.db import Database
from backend.models import AttachmentUpload, DocumentItem, ExportRequest, ImportFileRequest, SavedView, Snippet, Space

MAX_UPLOAD_BYTES = 25 * 1024 * 1024  # 25 MB


def resolve_paths() -> tuple[Path, Path, Path, Path, Path]:
    if getattr(sys, "frozen", False):
        base_dir = Path.home() / "Documents" / "DocVault"
        base_dir.mkdir(parents=True, exist_ok=True)
        frontend_dist = Path(sys._MEIPASS) / "frontend_dist"  # type: ignore[attr-defined]
    else:
        project_root = Path(__file__).resolve().parent.parent
        base_dir = Path(os.environ.get("DOCVAULT_DATA_DIR", str(project_root)))
        frontend_dist = project_root / "frontend" / "dist"
    return (
        base_dir / "docvault.db",
        base_dir / "backups",
        base_dir / "exports",
        base_dir / "attachments",
        frontend_dist,
    )


def safe_filename(name: str) -> str:
    cleaned = re.sub(r'[\\/:*?"<>|\n\r\t]+', "-", name).strip(" .-")
    return cleaned[:80] or "document"


def extract_docx_text(raw: bytes) -> str:
    with zipfile.ZipFile(io.BytesIO(raw)) as zf:
        xml_bytes = zf.read("word/document.xml")
    root = ET.fromstring(xml_bytes)
    ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
    paras: list[str] = []
    for p in root.findall(".//w:p", ns):
        texts = [t.text for t in p.findall(".//w:t", ns) if t.text]
        paras.append("".join(texts))
    return "\n".join(paras).strip()


def extract_pdf_text(raw: bytes) -> str:
    try:
        from pypdf import PdfReader  # type: ignore[import-not-found]

        reader = PdfReader(io.BytesIO(raw))
        return "\n\n".join((page.extract_text() or "").strip() for page in reader.pages).strip()
    except ImportError:
        pass
    try:
        import pdfplumber  # type: ignore[import-not-found]

        with pdfplumber.open(io.BytesIO(raw)) as pdf:
            return "\n\n".join((page.extract_text() or "").strip() for page in pdf.pages).strip()
    except ImportError:
        raise HTTPException(
            status_code=422,
            detail="PDF text extraction requires 'pypdf' or 'pdfplumber' installed in Python environment.",
        )


def extract_imported_file(filename: str, raw: bytes) -> tuple[str, str]:
    ext = Path(filename).suffix.lower()
    stem = Path(filename).stem.strip() or "Imported document"
    if ext == ".docx":
        body = extract_docx_text(raw)
    elif ext == ".pdf":
        body = extract_pdf_text(raw)
    elif ext in {".txt", ".md", ".csv", ".json", ".log"}:
        try:
            body = raw.decode("utf-8")
        except UnicodeDecodeError:
            body = raw.decode("cp1251", errors="replace")
        body = body.strip()
    else:
        raise HTTPException(status_code=400, detail=f"Unsupported import format: {ext or 'unknown'}")
    return stem, body


def build_docx(text: str, path: Path) -> None:
    from docx import Document
    from docx.enum.text import WD_ALIGN_PARAGRAPH
    from docx.shared import Cm, Pt

    doc = Document()
    style = doc.styles["Normal"]
    style.font.name = "Times New Roman"
    style.font.size = Pt(12)
    style.paragraph_format.space_after = Pt(0)
    for sec in doc.sections:
        sec.left_margin, sec.right_margin = Cm(3), Cm(1.5)
        sec.top_margin = sec.bottom_margin = Cm(2)

    lines = [ln.strip() for ln in text.replace("\r", "").split("\n")]
    title_i = next(
        (i for i, ln in enumerate(lines) if re.match(r"^(жалоба|претензия|formal claim|коммерческое предложение)\b", ln, re.I)),
        None,
    )
    prev_empty = False
    for i, ln in enumerate(lines):
        if not ln:
            if not prev_empty:
                doc.add_paragraph()
            prev_empty = True
            continue
        prev_empty = False
        p = doc.add_paragraph(ln)
        if title_i is not None and i < title_i:
            p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        elif i == title_i:
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            for run in p.runs:
                run.bold = True
        else:
            p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
            p.paragraph_format.first_line_indent = Cm(1.25)
    doc.save(path)


def open_local_file(path: Path) -> None:
    if sys.platform == "darwin":
        subprocess.Popen(["open", str(path)])
    elif sys.platform == "win32":
        os.startfile(str(path))  # type: ignore[attr-defined]


def create_app(db_path: Path | None = None, export_dir: Path | None = None, enable_backups: bool = True) -> FastAPI:
    default_db, default_backups, default_exports, default_attachments, frontend_dist = resolve_paths()
    db = Database(db_path or default_db, default_backups if enable_backups else None)
    exports_path = export_dir or default_exports
    attachments_path = (db_path.parent / "attachments") if db_path else default_attachments
    if enable_backups:
        db.start_backup_thread()

    app = FastAPI(title="DocVault", version="0.3.0")

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok", "mode": "server"}

    # --- Spaces ---
    @app.get("/api/spaces")
    def list_spaces() -> list[dict]:
        return db.list_spaces()

    @app.post("/api/spaces", status_code=201)
    def save_space(sp: Space) -> dict:
        return db.save_space(sp)

    @app.put("/api/spaces/{space_id}")
    def update_space(space_id: str, sp: Space) -> dict:
        if sp.id != space_id:
            raise HTTPException(status_code=400, detail="space_id mismatch")
        return db.save_space(sp)

    @app.delete("/api/spaces/{space_id}", status_code=204)
    def delete_space(space_id: str) -> None:
        if not db.delete_space(space_id):
            raise HTTPException(status_code=404, detail="Space not found")

    # --- Documents ---
    @app.get("/api/documents")
    def list_documents(
        space_id: str | None = Query(default=None),
        q: str = Query(default=""),
        num: str = Query(default=""),
        status: str = Query(default=""),
    ) -> list[dict]:
        return db.list_documents(space_id=space_id, q=q, num=num, status=status)

    @app.post("/api/documents", status_code=201)
    def create_document(doc: DocumentItem) -> dict:
        try:
            return db.create_document(doc)
        except sqlite3.IntegrityError:
            raise HTTPException(status_code=409, detail="Document with this id already exists")

    @app.put("/api/documents/{doc_id}")
    def update_document(doc_id: str, doc: DocumentItem) -> dict:
        if doc.id != doc_id:
            raise HTTPException(status_code=400, detail="doc_id mismatch")
        updated = db.update_document(doc_id, doc)
        if updated is None:
            raise HTTPException(status_code=404, detail="Document not found")
        return updated

    @app.delete("/api/documents/{doc_id}", status_code=204)
    def delete_document(doc_id: str) -> None:
        if not db.delete_document(doc_id):
            raise HTTPException(status_code=404, detail="Document not found")

    # --- History & Trash ---
    @app.get("/api/documents/{doc_id}/history")
    def get_history(doc_id: str) -> list[dict]:
        return db.get_history(doc_id)

    @app.get("/api/trash")
    def get_trash(space_id: str | None = Query(default=None)) -> list[dict]:
        return db.get_trash(space_id=space_id)

    @app.post("/api/history/{hid}/restore")
    def restore_history(hid: int) -> dict:
        restored = db.restore_history(hid)
        if restored is None:
            raise HTTPException(status_code=404, detail="Version not found")
        return restored

    # --- Saved Views ---
    @app.get("/api/views")
    def list_views(space_id: str | None = Query(default=None)) -> list[dict]:
        return db.list_views(space_id=space_id)

    @app.post("/api/views", status_code=201)
    def save_view(view: SavedView) -> dict:
        return db.save_view(view)

    @app.delete("/api/views/{view_id}", status_code=204)
    def delete_view(view_id: str) -> None:
        if not db.delete_view(view_id):
            raise HTTPException(status_code=404, detail="View not found")

    # --- Snippets ---
    @app.get("/api/snippets")
    def list_snippets(space_id: str | None = Query(default=None)) -> list[dict]:
        return db.list_snippets(space_id=space_id)

    @app.post("/api/snippets", status_code=201)
    def save_snippet(sn: Snippet) -> dict:
        return db.save_snippet(sn)

    @app.delete("/api/snippets/{snippet_id}", status_code=204)
    def delete_snippet(snippet_id: str) -> None:
        if not db.delete_snippet(snippet_id):
            raise HTTPException(status_code=404, detail="Snippet not found")

    # --- File Import (.docx / .pdf / .txt / .md) ---
    @app.post("/api/import")
    def import_file(req: ImportFileRequest) -> dict[str, str]:
        try:
            raw = base64.b64decode(req.data_b64)
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid base64 payload")
        if len(raw) > MAX_UPLOAD_BYTES:
            raise HTTPException(status_code=413, detail="File too large (max 25 MB)")
        title, body = extract_imported_file(req.filename, raw)
        return {"title": title, "body": body}

    # --- Attachments ---
    @app.get("/api/documents/{doc_id}/attachments")
    def list_attachments(doc_id: str) -> list[dict]:
        return db.list_attachments(doc_id)

    @app.post("/api/documents/{doc_id}/attachments", status_code=201)
    def upload_attachment(doc_id: str, req: AttachmentUpload) -> dict:
        try:
            raw = base64.b64decode(req.data_b64)
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid base64 payload")
        if len(raw) > MAX_UPLOAD_BYTES:
            raise HTTPException(status_code=413, detail="File too large (max 25 MB)")
        att_id = uuid.uuid4().hex[:12]
        doc_dir = attachments_path / safe_filename(doc_id)
        doc_dir.mkdir(parents=True, exist_ok=True)
        stored = doc_dir / f"{att_id}_{safe_filename(req.name)}"
        stored.write_bytes(raw)
        return db.add_attachment(att_id, doc_id, req.name, req.mime, len(raw), str(stored))

    @app.get("/api/attachments/{att_id}/download")
    def download_attachment(att_id: str) -> FileResponse:
        att = db.get_attachment(att_id)
        if not att:
            raise HTTPException(status_code=404, detail="Attachment not found")
        p = Path(att["stored_path"])
        if not p.exists():
            raise HTTPException(status_code=404, detail="Attachment file missing on disk")
        return FileResponse(p, filename=att["name"], media_type=att["mime"])

    @app.delete("/api/attachments/{att_id}", status_code=204)
    def delete_attachment(att_id: str) -> None:
        att = db.delete_attachment(att_id)
        if not att:
            raise HTTPException(status_code=404, detail="Attachment not found")
        Path(att["stored_path"]).unlink(missing_ok=True)

    # --- Export ---
    @app.post("/api/export/docx")
    def export_docx(req: ExportRequest) -> dict[str, str]:
        if not req.text.strip():
            raise HTTPException(status_code=400, detail="Empty text")
        exports_path.mkdir(parents=True, exist_ok=True)
        base = safe_filename(req.filename)
        target = exports_path / f"{base}.docx"
        n = 2
        while target.exists():
            target = exports_path / f"{base} ({n}).docx"
            n += 1
        build_docx(req.text, target)
        if req.open_after:
            open_local_file(target)
        return {"path": str(target), "name": target.name}

    # --- Static built frontend ---
    if frontend_dist.exists():
        assets_dir = frontend_dist / "assets"
        if assets_dir.exists():
            app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

        @app.get("/")
        def index() -> FileResponse:
            return FileResponse(frontend_dist / "index.html", headers={"Cache-Control": "no-cache"})

    return app


app = create_app()
