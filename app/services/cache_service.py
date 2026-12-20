"""Redis cache for /query answers.

Design:
- Key: qa:{owner_id}:{doc_id}:{version}:{sha256(normalised question)}
- `version` comes from a per-document counter (qa:ver:{doc_id}). Bumping it on
  delete/re-process invalidates every cached answer for that document in O(1),
  with no SCAN.
- Fails open: any Redis error is logged and treated as a cache miss, so a Redis
  outage never breaks /query.
"""
import hashlib
import json
import logging

import redis.asyncio as aioredis

from app.config import settings

logger = logging.getLogger(__name__)

_client: aioredis.Redis | None = None


def _get_client() -> aioredis.Redis:
    global _client
    if _client is None:
        _client = aioredis.from_url(
            settings.REDIS_URL,
            encoding="utf-8",
            decode_responses=True,
            socket_timeout=0.5,
            socket_connect_timeout=0.5,
        )
    return _client


def normalise_question(question: str) -> str:
    return " ".join(question.split()).lower()


def _question_hash(question: str) -> str:
    return hashlib.sha256(normalise_question(question).encode("utf-8")).hexdigest()


async def _version(client: aioredis.Redis, document_id: int) -> str:
    return await client.get(f"qa:ver:{document_id}") or "0"


async def get_cached_answer(owner_id: int, document_id: int, question: str) -> dict | None:
    if not settings.QUERY_CACHE_ENABLED:
        return None
    try:
        client = _get_client()
        ver = await _version(client, document_id)
        raw = await client.get(f"qa:{owner_id}:{document_id}:{ver}:{_question_hash(question)}")
        return json.loads(raw) if raw else None
    except Exception as exc:  # fail open
        logger.warning("query cache get failed: %s", exc)
        return None


async def set_cached_answer(owner_id: int, document_id: int, question: str, payload: dict) -> None:
    if not settings.QUERY_CACHE_ENABLED:
        return
    try:
        client = _get_client()
        ver = await _version(client, document_id)
        await client.set(
            f"qa:{owner_id}:{document_id}:{ver}:{_question_hash(question)}",
            json.dumps(payload),
            ex=settings.QUERY_CACHE_TTL_SECONDS,
        )
    except Exception as exc:
        logger.warning("query cache set failed: %s", exc)


async def invalidate_document(document_id: int) -> None:
    """Drop all cached answers for a document (call on delete / re-process)."""
    if not settings.QUERY_CACHE_ENABLED:
        return
    try:
        await _get_client().incr(f"qa:ver:{document_id}")
    except Exception as exc:
        logger.warning("query cache invalidate failed: %s", exc)
