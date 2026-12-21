import re
from pypdf import PdfReader
from fastapi import UploadFile
import io


def extract_pages_from_pdf(file_bytes: bytes) -> list[str]:
    """One string per PDF page. Blank pages stay in the list so page numbers hold."""
    pdf = PdfReader(io.BytesIO(file_bytes))
    return [page.extract_text() or "" for page in pdf.pages]


def extract_text_from_pdf(file_bytes: bytes) -> str:
    return "\n".join(t for t in extract_pages_from_pdf(file_bytes) if t).strip()


def clean_text(text: str) -> str:
    text = re.sub(r'\s+', ' ', text)
    text = re.sub(r'[^\x00-\x7F]+', ' ', text)
    return text.strip()


def chunk_text(text: str, chunk_size: int = 500, overlap: int = 50) -> list[str]:
    words = text.split()
    chunks = []
    start = 0

    while start < len(words):
        end = start + chunk_size
        chunk = " ".join(words[start:end])
        chunks.append(chunk)
        start += chunk_size - overlap

    return chunks


def chunk_pages(
    pages: list[str], chunk_size: int = 500, overlap: int = 50
) -> tuple[str, list[tuple[str, int, int]]]:
    """Chunk across pages, keeping the first and last page (1-based) of every chunk."""
    words: list[str] = []
    word_pages: list[int] = []
    for number, page_text in enumerate(pages, start=1):
        page_words = clean_text(page_text).split()
        words.extend(page_words)
        word_pages.extend([number] * len(page_words))

    chunks = []
    for i, content in enumerate(chunk_text(" ".join(words), chunk_size, overlap)):
        start = i * (chunk_size - overlap)
        end = min(start + chunk_size, len(words)) - 1
        chunks.append((content, word_pages[start], word_pages[end]))
    return " ".join(words), chunks


async def process_pdf(file: UploadFile) -> tuple[str, list[str]]:
    file_bytes = await file.read()
    raw_text = extract_text_from_pdf(file_bytes)
    cleaned = clean_text(raw_text)
    chunks = chunk_text(cleaned)
    return cleaned, chunks