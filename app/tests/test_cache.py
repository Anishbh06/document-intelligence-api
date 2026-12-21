"""Unit tests for the Redis query cache. Use fakeredis, so no Redis/DB/Gemini needed."""
from types import SimpleNamespace

import fakeredis.aioredis
import pytest
from fastapi import Response

from app.api.routes import query as query_route
from app.services import cache_service


@pytest.fixture
def fake_redis(monkeypatch):
    client = fakeredis.aioredis.FakeRedis(decode_responses=True)
    monkeypatch.setattr(cache_service, "_client", client)
    return client


PAYLOAD = {"answer": "42", "citations": []}


async def test_miss_then_hit(fake_redis):
    assert await cache_service.get_cached_answer(1, 10, "What is it?") is None
    await cache_service.set_cached_answer(1, 10, "What is it?", PAYLOAD)
    assert await cache_service.get_cached_answer(1, 10, "What is it?") == PAYLOAD


async def test_question_normalised(fake_redis):
    await cache_service.set_cached_answer(1, 10, "What is it?", PAYLOAD)
    assert await cache_service.get_cached_answer(1, 10, "  what   IS it? ") == PAYLOAD


async def test_other_user_cannot_read_entry(fake_redis):
    await cache_service.set_cached_answer(1, 10, "q", PAYLOAD)
    assert await cache_service.get_cached_answer(2, 10, "q") is None


async def test_invalidate_document_clears_entries(fake_redis):
    await cache_service.set_cached_answer(1, 10, "q", PAYLOAD)
    await cache_service.set_cached_answer(1, 11, "q", PAYLOAD)
    await cache_service.invalidate_document(10)
    assert await cache_service.get_cached_answer(1, 10, "q") is None
    assert await cache_service.get_cached_answer(1, 11, "q") == PAYLOAD


async def test_ttl_is_set(fake_redis):
    await cache_service.set_cached_answer(1, 10, "q", PAYLOAD)
    keys = [k async for k in fake_redis.scan_iter("qa:1:*")]
    assert 0 < await fake_redis.ttl(keys[0]) <= cache_service.settings.QUERY_CACHE_TTL_SECONDS


async def test_redis_down_fails_open(monkeypatch):
    class Broken:
        async def get(self, *a, **k): raise ConnectionError("down")
        async def set(self, *a, **k): raise ConnectionError("down")
        async def incr(self, *a, **k): raise ConnectionError("down")
    monkeypatch.setattr(cache_service, "_client", Broken())
    assert await cache_service.get_cached_answer(1, 10, "q") is None
    await cache_service.set_cached_answer(1, 10, "q", PAYLOAD)
    await cache_service.invalidate_document(10)


async def test_disabled_flag(fake_redis, monkeypatch):
    monkeypatch.setattr(cache_service.settings, "QUERY_CACHE_ENABLED", False)
    await cache_service.set_cached_answer(1, 10, "q", PAYLOAD)
    assert await cache_service.get_cached_answer(1, 10, "q") is None
    assert await fake_redis.dbsize() == 0


# --- route behaviour: second identical question skips embedding + Gemini ---

def _patch_route(monkeypatch, owned=True):
    calls = {"embed": 0, "gen": 0}
    chunk = SimpleNamespace(id=1, chunk_index=0, content="text", page_start=1, page_end=1)

    class Repo:
        def __init__(self, db): pass
        async def get_document(self, doc_id, owner_id):
            return SimpleNamespace(id=doc_id) if owned else None
        async def search_similar_chunks(self, **kw): return [chunk]

    async def embed(q): calls["embed"] += 1; return [0.0]
    async def gen(q, chunks): calls["gen"] += 1; return "answer"

    monkeypatch.setattr(query_route, "DocumentRepository", Repo)
    monkeypatch.setattr(query_route, "get_embedding", embed)
    monkeypatch.setattr(query_route, "generate_answer", gen)
    return calls


async def test_route_second_call_is_cache_hit(fake_redis, monkeypatch):
    calls = _patch_route(monkeypatch)
    user = SimpleNamespace(id=1)
    req = query_route.QueryRequest(document_id=10, question="Hello?")

    r1 = Response()
    first = await query_route.query_document(req, r1, user, None)
    r2 = Response()
    second = await query_route.query_document(req, r2, user, None)

    assert r1.headers["x-cache"] == "MISS"
    assert r2.headers["x-cache"] == "HIT"
    assert calls == {"embed": 1, "gen": 1}
    assert (second["answer"] if isinstance(second, dict) else second.answer) == first.answer


async def test_route_ownership_checked_before_cache(fake_redis, monkeypatch):
    _patch_route(monkeypatch, owned=False)
    await cache_service.set_cached_answer(1, 10, "Hello?", PAYLOAD)
    req = query_route.QueryRequest(document_id=10, question="Hello?")
    with pytest.raises(Exception) as e:
        await query_route.query_document(req, Response(), SimpleNamespace(id=1), None)
    assert getattr(e.value, "status_code", None) == 404


async def test_delete_other_users_document_touches_nothing(fake_redis, monkeypatch):
    """Non-owner delete must 404 without deleting jobs or invalidating the cache."""
    from app.api.routes import upload as up
    log = []

    class Doc:
        def __init__(self, db): pass
        async def get_document(self, i, owner_id): return None
        async def delete_document(self, i, owner_id): log.append("doc"); return False

    class Jobs:
        def __init__(self, db): pass
        async def delete_jobs_by_document_id(self, i): log.append("jobs")

    monkeypatch.setattr(up, "DocumentRepository", Doc)
    monkeypatch.setattr(up, "JobRepository", Jobs)
    with pytest.raises(Exception) as e:
        await up.delete_document(10, SimpleNamespace(id=2), None)
    assert getattr(e.value, "status_code", None) == 404
    assert log == []
