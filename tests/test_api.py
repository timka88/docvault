from __future__ import annotations

from pathlib import Path
from fastapi.testclient import TestClient

from backend.app import create_app


def make_client(tmp_path: Path) -> TestClient:
    app = create_app(
        db_path=tmp_path / "test.db",
        export_dir=tmp_path / "exports",
        enable_backups=False,
    )
    return TestClient(app)


def test_seeded_spaces_and_documents(tmp_path: Path) -> None:
    client = make_client(tmp_path)
    spaces = client.get("/api/spaces").json()
    assert len(spaces) >= 3
    ids = {s["id"] for s in spaces}
    assert {"claims", "sales", "hr"}.issubset(ids)

    docs = client.get("/api/documents", params={"space_id": "claims"}).json()
    assert len(docs) == 2


def test_fts5_and_normalized_code_search(tmp_path: Path) -> None:
    client = make_client(tmp_path)
    by_fts = client.get("/api/documents", params={"space_id": "claims", "q": "Новороссийск"}).json()
    assert len(by_fts) == 1
    assert by_fts[0]["id"] == "c1"

    by_num = client.get("/api/documents", params={"space_id": "claims", "num": "5104218"}).json()
    assert len(by_num) == 1
    assert by_num[0]["id"] == "c1"

    by_contract = client.get("/api/documents", params={"space_id": "claims", "num": "ст2026118"}).json()
    assert len(by_contract) == 1
    assert by_contract[0]["id"] == "c1"


def test_crud_history_and_restore(tmp_path: Path) -> None:
    client = make_client(tmp_path)
    new_doc = {
        "id": "doc-test-1",
        "space_id": "sales",
        "title": "Test Proposal",
        "date": "2026-12-20",
        "status": "wait",
        "fields": {"client": "Acme Corp", "amount": "$5,000"},
        "notes": "Initial draft",
        "body": "Proposal for Acme Corp.",
    }
    r = client.post("/api/documents", json=new_doc)
    assert r.status_code == 201

    edited = {**new_doc, "title": "Test Proposal v2", "status": "win"}
    r = client.put("/api/documents/doc-test-1", json=edited)
    assert r.status_code == 200

    hist = client.get("/api/documents/doc-test-1/history").json()
    assert len(hist) == 1
    assert hist[0]["version"]["title"] == "Test Proposal"

    # Delete and restore from trash
    assert client.delete("/api/documents/doc-test-1").status_code == 204
    trash = client.get("/api/trash", params={"space_id": "sales"}).json()
    assert any(item["version"]["id"] == "doc-test-1" for item in trash)

    hid = trash[0]["hid"]
    restored = client.post(f"/api/history/{hid}/restore").json()
    assert restored["title"] == "Test Proposal v2"


def test_saved_views_and_docx_export(tmp_path: Path) -> None:
    client = make_client(tmp_path)
    view = {"id": "v1", "space_id": "claims", "name": "Won claims", "filters": {"status": "win"}}
    assert client.post("/api/views", json=view).status_code == 201
    views = client.get("/api/views", params={"space_id": "claims"}).json()
    assert len(views) == 1
    assert views[0]["name"] == "Won claims"

    exp = client.post(
        "/api/export/docx",
        json={"text": "To: Partner\n\nFORMAL CLAIM\n\nBody text.", "filename": "claim-test", "open_after": False},
    )
    assert exp.status_code == 200
    out_path = Path(exp.json()["path"])
    assert out_path.exists()
    assert out_path.suffix == ".docx"
