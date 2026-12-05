"use client";

import { FormEvent, Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

import ChatMessage from "@/components/ChatMessage";
import Loader from "@/components/Loader";
import StatusBadge from "@/components/StatusBadge";
import { getJob, queryDocument } from "@/lib/api";
import { Citation, JobResponse } from "@/lib/types";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
}

function ChatInner() {
  const jobId = useSearchParams().get("job") ?? "";

  const [job, setJob] = useState<JobResponse | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [loadingJob, setLoadingJob] = useState(true);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const loadJob = async () => {
      try {
        const result = await getJob(jobId);
        if (!mounted) return;
        setJob(result);
      } catch (err) {
        if (!mounted) return;
        setError(err instanceof Error ? err.message : "Could not load job.");
      } finally {
        if (mounted) setLoadingJob(false);
      }
    };
    void loadJob();
    return () => {
      mounted = false;
    };
  }, [jobId]);

  const canAsk = useMemo(
    () => Boolean(job?.document_id) && job?.status === "completed" && !asking,
    [job, asking],
  );

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!question.trim() || !job?.document_id || !canAsk) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: question.trim(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setQuestion("");
    setError(null);
    setAsking(true);

    try {
      const response = await queryDocument(job.document_id, userMessage.content);
      const assistantMessage: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: response.answer,
        citations: response.citations,
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to query document.");
    } finally {
      setAsking(false);
    }
  };

  return (
    <section className="mx-auto mt-6 max-w-4xl">
      <div className="rounded-3xl bg-card p-6 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-mute">Document Chat</p>
            <h1 className="text-xl font-semibold text-ink">{job?.filename ?? "Your document"}</h1>
          </div>
          {job && <StatusBadge status={job.status} />}
        </div>

        {loadingJob && (
          <div className="mt-6">
            <Loader label="Loading job context..." />
          </div>
        )}

        {!loadingJob && !job && (
          <p className="mt-6 text-sm text-mute">No job found for this session.</p>
        )}

        {job && (
          <>
            <div className="mt-6 h-[55vh] space-y-4 overflow-y-auto rounded-2xl border border-line bg-bg2 p-4">
              {messages.length === 0 && (
                <p className="text-sm text-mute">
                  Ask your first question about <span className="font-medium">{job.filename}</span>.
                </p>
              )}
              {messages.map((message) => (
                <ChatMessage
                  key={message.id}
                  role={message.role}
                  content={message.content}
                  citations={message.citations}
                />
              ))}
              {asking && <Loader label="Generating answer..." />}
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                disabled={!canAsk}
                rows={3}
                placeholder={
                  canAsk
                    ? "Ask anything about the uploaded document..."
                    : "Waiting for document to complete processing..."
                }
                className="w-full rounded-2xl border border-line bg-card px-4 py-3 text-sm text-ink outline-none transition focus:border-accent"
              />
              <div className="flex items-center justify-between">
                <p className="text-xs text-mute">
                  {job.document_id ? "Answers cite the passages they came from." : "Document is still being processed"}
                </p>
                <button
                  type="submit"
                  disabled={!canAsk || !question.trim()}
                  className="rounded-xl bg-accent px-4 py-2 text-sm font-medium text-onacc transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Send
                </button>
              </div>
            </form>
          </>
        )}

        {error && <p className="mt-4 text-sm text-bad">{error}</p>}
      </div>
    </section>
  );
}


export default function ChatPage() {
  return (
    <Suspense fallback={null}>
      <ChatInner />
    </Suspense>
  );
}
