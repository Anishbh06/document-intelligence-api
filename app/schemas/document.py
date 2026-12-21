from datetime import datetime
from pydantic import BaseModel, Field


class DocumentChunkResponse(BaseModel):
    id: int
    chunk_index: int
    content: str
    page_start: int | None = None
    page_end: int | None = None

    model_config = {"from_attributes": True}


class DocumentResponse(BaseModel):
    id: int
    filename: str
    created_at: datetime
    chunk_count: int

    model_config = {"from_attributes": True}


class UploadResponse(BaseModel):
    message: str
    document: DocumentResponse


class QueryRequest(BaseModel):
    document_id: int
    question: str = Field(..., min_length=1, description="Question must not be empty")


class QueryResponse(BaseModel):
    answer: str
    citations: list[DocumentChunkResponse]

class DocumentListResponse(BaseModel):
    documents: list[DocumentResponse]
    total: int