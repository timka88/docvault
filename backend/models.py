from __future__ import annotations

from typing import Any, Literal
from pydantic import BaseModel, Field


class FieldDef(BaseModel):
    key: str
    label_ru: str
    label_en: str
    type: Literal["text", "date", "number", "tags", "code"] = "text"
    filterable: bool = True
    template_auto: bool = True


class StatusLabels(BaseModel):
    win_ru: str = "Успех"
    win_en: str = "Won"
    lose_ru: str = "Неудача"
    lose_en: str = "Lost"
    wait_ru: str = "В работе"
    wait_en: str = "Pending"


class Space(BaseModel):
    id: str
    name_ru: str
    name_en: str
    icon: str = "📄"
    fields: list[FieldDef] = Field(default_factory=list)
    statuses: StatusLabels = Field(default_factory=StatusLabels)


class DocumentItem(BaseModel):
    id: str
    space_id: str
    title: str
    date: str = ""
    status: Literal["win", "lose", "wait"] = "wait"
    fields: dict[str, Any] = Field(default_factory=dict)
    notes: str = ""
    body: str = ""
    updated_at: str = ""


class SavedView(BaseModel):
    id: str
    space_id: str
    name: str
    filters: dict[str, Any] = Field(default_factory=dict)


class Snippet(BaseModel):
    id: str
    space_id: str
    title: str
    shortcut: str = ""
    body: str = ""


class AttachmentUpload(BaseModel):
    name: str
    mime: str = "application/octet-stream"
    data_b64: str


class ImportFileRequest(BaseModel):
    filename: str
    data_b64: str


class ExportRequest(BaseModel):
    text: str
    filename: str = "document"
    open_after: bool = True
