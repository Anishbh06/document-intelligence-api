"""Measure /query latency with and without the Redis cache against a RUNNING stack.

    docker compose up -d
    python scripts/bench_cache.py --pdf path/to/file.pdf --questions 10

Asks N distinct questions twice. The first pass is a cache MISS (embedding + vector
search + Gemini), the second pass is a HIT (Redis only). Prints p50/p95 for both and
the number of Gemini calls saved. Needs GEMINI_API_KEY set for the API. Free-tier
Gemini rate limits may slow the MISS pass; that is real and is reported as measured.
"""
import argparse
import statistics
import time
import uuid

import httpx

QUESTIONS = [
    "What is this document about?", "Summarise the main points.", "Who is the author?",
    "What are the key skills mentioned?", "What is the most recent experience?",
    "Which technologies are mentioned?", "What education is listed?",
    "What projects are described?", "Is there any contact information?",
    "What are the main achievements?", "What is the overall conclusion?",
    "Which dates are mentioned?",
]


def pct(values, p):
    values = sorted(values)
    return values[min(len(values) - 1, int(round(p * (len(values) - 1))))]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://localhost:8000/api/v1")
    ap.add_argument("--pdf", required=True)
    ap.add_argument("--questions", type=int, default=8)
    a = ap.parse_args()

    c = httpx.Client(base_url=a.base, timeout=120)
    u = f"bench_{uuid.uuid4().hex[:8]}"
    creds = {"username": u, "email": f"{u}@example.com", "password": "BenchPass1!"}
    r = c.post("/auth/register", json=creds)
    r.raise_for_status()
    c.headers["Authorization"] = f"Bearer {r.json()['access_token']}"

    with open(a.pdf, "rb") as f:
        job = c.post("/upload", files={"file": ("bench.pdf", f, "application/pdf")}).json()["job"]
    doc_id = None
    for _ in range(120):
        p = c.get(f"/jobs/{job['id']}").json()
        if p["status"] == "completed":
            doc_id = p["document_id"]
            break
        if p["status"] == "failed":
            raise SystemExit(f"processing failed: {p.get('error_message')}")
        time.sleep(1)
    if doc_id is None:
        raise SystemExit("processing timed out")

    qs = QUESTIONS[: a.questions]
    results = {"MISS": [], "HIT": []}
    for _pass in range(2):
        for q in qs:
            t = time.perf_counter()
            r = c.post("/query", json={"document_id": doc_id, "question": q})
            ms = (time.perf_counter() - t) * 1000
            if r.status_code != 200:
                print("query failed:", r.status_code, r.text[:200])
                continue
            results[r.headers.get("x-cache", "?")].append(ms)

    c.delete(f"/documents/{doc_id}")
    for k in ("MISS", "HIT"):
        v = results.get(k, [])
        if v:
            print(f"{k:4} n={len(v):2} p50={statistics.median(v):7.0f} ms  p95={pct(v, 0.95):7.0f} ms")
    if results["MISS"] and results["HIT"]:
        print(f"speed-up (p50): {statistics.median(results['MISS']) / statistics.median(results['HIT']):.1f}x")
        print(f"Gemini calls saved on 2nd pass: {len(results['HIT'])} of {len(results['HIT']) + len(results['MISS'])}")


if __name__ == "__main__":
    main()
