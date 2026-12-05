"use client";

import { useEffect, useState } from "react";
import { ApiCall, subscribe } from "@/lib/apiLog";

const METHOD_COLOR: Record<string, string> = {
  GET: "text-[#2563eb]",
  POST: "text-ok",
  PUT: "text-warn",
  DELETE: "text-bad",
};

export default function ApiLog({ className = "" }: { className?: string }) {
  const [calls, setCalls] = useState<ApiCall[]>([]);
  useEffect(() => subscribe(setCalls), []);

  return (
    <div className={`rounded-2xl border border-line bg-card p-4 shadow-soft ${className}`}>
      <p className="text-sm font-semibold text-ink">Live API calls</p>
      <p className="mb-3 text-xs text-mute">Real requests from this page to the FastAPI backend.</p>
      <div className="max-h-72 space-y-1.5 overflow-y-auto font-mono text-[12px]">
        {calls.length === 0 && <p className="text-mute">Waiting for the first request…</p>}
        {calls.map((c) => (
          <div key={c.id} className="grid grid-cols-[48px_1fr_auto] items-center gap-2 rounded-lg bg-bg px-2.5 py-1.5">
            <span className={`text-[11px] font-bold ${METHOD_COLOR[c.method] ?? "text-ink"}`}>{c.method}</span>
            <span className="truncate text-ink">{c.path}</span>
            <span className={`rounded px-1.5 text-[11px] font-bold ${c.status < 400 ? "bg-ok/10 text-ok" : "bg-bad/10 text-bad"}`}>{c.status}</span>
            <span className="col-span-2 col-start-2 -mt-1 text-[11px] text-mute">{c.ms} ms</span>
          </div>
        ))}
      </div>
    </div>
  );
}
