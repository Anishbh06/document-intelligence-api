# Document Intelligence API

[![tests](https://github.com/Anishbh06/document-intelligence-api/actions/workflows/ci.yml/badge.svg)](https://github.com/Anishbh06/document-intelligence-api/actions/workflows/ci.yml)

Upload PDFs, then ask questions about them and get answers with citations from the document. It is a RAG (retrieval-augmented generation) backend with a small Next.js frontend. Every user only sees their own documents.

Demo video (upload, Q&A with citations, architecture): https://www.loom.com/share/8380ed4d4ef548418343beb349c47717

I previously hosted this on free tiers (Render, Vercel). Those instances have expired, so run it locally with the steps below.

## How it works

1. `POST /api/v1/upload` stores the PDF and returns a `job_id` straight away.
2. A Celery worker extracts the text, splits it into chunks, embeds each chunk with Gemini and stores the vectors in Postgres (pgvector).
3. The frontend polls the job until it is done.
4. `POST /api/v1/query` embeds the question, pulls the closest chunks from the user's document, and asks Gemini to answer using only those chunks. The response includes the chunks it used as citations.

Uploads go through a queue because embedding a long PDF takes far longer than a request should stay open.

## Stack

- Backend: FastAPI, SQLAlchemy 2 (async) + Alembic, PostgreSQL with pgvector, Celery + Redis, JWT auth with bcrypt, a rate-limit middleware
- AI: Gemini (embeddings and generation)
- Frontend: Next.js 14, Tailwind

## Run it

You need Docker and a free Gemini API key from Google AI Studio.

```bash
cp .env.example .env      # set GEMINI_API_KEY and SECRET_KEY
docker-compose up --build
```

API on http://localhost:10000/docs, frontend on http://localhost:3000.

## Tests

The tests call the real API through an ASGI client, so they need Postgres (with the pgvector extension) and Redis running, for example the compose services, and `DATABASE_URL` / `REDIS_URL` set:

```bash
pip install -r requirements.txt
pytest
```

They cover auth, upload validation, query validation, and the main rule of the app: user B cannot see or query user A's documents (`app/tests/test_isolation.py`). The one test that needs a real answer from Gemini needs a valid `GEMINI_API_KEY`.

## Layout

```
app/
  api/routes/   auth, upload, jobs, query, documents
  core/         security, celery config
  services/     PDF parsing, embeddings, RAG
  models/       users, documents, chunks, jobs
  tasks/        Celery tasks
  tests/
frontend/       Next.js app
```

## Known gaps

- No OCR, so scanned PDFs without a text layer produce no chunks.
- Retrieval is plain vector search. A re-ranking step or hybrid keyword search would likely improve answers on long documents.
- Tests need real Postgres and Redis. I'd like to add a Gemini stub so the full suite runs with no API key.
