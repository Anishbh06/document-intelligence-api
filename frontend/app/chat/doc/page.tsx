"use client";

import { FormEvent, Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useEffect } from "react";

import ApiLog from "@/components/ApiLog";
import ChatMessage from "@/components/ChatMessage";
import Loader from "@/components/Loader";
import { getDocuments, queryDocument } from "@/lib/api";
import { Citation, DocumentResponse } from "@/lib/types";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
}

function DocChatInner() {
  const documentId = Number(useSearchParams().get("id"));

  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [docs, setDocs] = useState<DocumentResponse[]>([]);

  useEffect(() => {
    getDocuments().then((r) => setDocs(r.documents)).catch(() => {});
  }, []);
  const current = docs.find((d) => d.id === documentId);

  const canAsk = useMemo(
    () => !isNaN(documentId) && documentId > 0 && !asking,
    [documentId, asking]
  );

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void ask(question);
  };

  const ask = async (text: string) => {
    if (!text.trim() || !canAsk) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: text.trim(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setQuestion("");
    setError(null);
    setAsking(true);

    try {
      const response = await queryDocument(documentId, userMessage.content);
      const assistantMessage: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: response.answer,
        citations: response.citations,
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to query document."
      );
    } finally {
      setAsking(false);
    }
  };

  const suggestions = ["Summarize this document in 3 bullets", "What are the key numbers or dates?"];

  const send = (text: string) => void ask(text);

  return (
    <section className="mx-auto mt-2 grid max-w-6xl gap-5 md:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="self-start rounded-2xl bg-bg2 p-4">
        <p className="text-xs uppercase tracking-wide text-mute">Library</p>
        <ul className="mt-3 space-y-1">
          {docs.map((d) => (
            <li key={d.id}>
              <Link
                href={`/chat/doc?id=${d.id}`}
                className={`block truncate rounded-lg px-3 py-2 text-sm transition ${
                  d.id === documentId ? "bg-card font-medium text-ink shadow-soft" : "text-mute hover:bg-card hover:text-ink"
                }`}
              >
                {d.filename}
              </Link>
            </li>
          ))}
          {docs.length === 0 && <li className="px-3 py-2 text-sm text-mute">Loading…</li>}
        </ul>
        <Link href="/" className="mt-4 block rounded-lg border border-dashed border-line px-3 py-2 text-center text-sm text-mute transition hover:border-accent hover:text-accent">
          + Add a PDF
        </Link>
        <ApiLog className="mt-4 hidden md:block" />
      </aside>

      <div className="flex min-h-[70vh] flex-col rounded-2xl bg-card p-6 shadow-soft">
        <div className="border-b border-line pb-4">
          <p className="text-xs uppercase tracking-wide text-mute">Reading</p>
          <h1 className="text-2xl text-ink">{current?.filename ?? "Your document"}</h1>
          {current && <p className="mt-1 text-xs text-mute">{current.chunk_count} {current.chunk_count === 1 ? "passage" : "passages"} indexed</p>}
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto py-6">
          {messages.length === 0 && (
            <div>
              <p className="font-serif text-lg text-mute">Ask anything. Every answer points back to the passage it came from.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {suggestions.map((q) => (
                  <button key={q} type="button" onClick={() => send(q)} className="rounded-full border border-line bg-bg px-4 py-2 text-sm text-ink transition hover:border-accent hover:text-accent">
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m) => (
            <ChatMessage key={m.id} role={m.role} content={m.content} citations={m.citations} />
          ))}
          {asking && <Loader label="Reading the document..." />}
          {error && <p className="text-sm text-bad">{error}</p>}
        </div>

        <form id="ask-form" onSubmit={handleSubmit} className="flex items-end gap-3 border-t border-line pt-4">
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); (e.currentTarget.form as HTMLFormElement).requestSubmit(); } }}
            disabled={!canAsk}
            rows={2}
            placeholder={canAsk ? "Ask about this document…" : "Document not available for chat."}
            className="flex-1 resize-none rounded-xl border border-line px-4 py-3 text-sm outline-none transition focus:border-accent"
          />
          <button type="submit" disabled={!canAsk || !question.trim()} className="rounded-xl bg-accent px-5 py-3 text-sm font-medium text-onacc transition hover:brightness-110 disabled:opacity-50">
            Ask
          </button>
        </form>
      </div>
    </section>
  );
}

export default function DocChatPage() {
  return (
    <Suspense fallback={null}>
      <DocChatInner />
    </Suspense>
  );
}
