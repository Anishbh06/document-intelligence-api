"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/Loader";
import { deleteDocument, getDocuments } from "@/lib/api";
import { DocumentResponse } from "@/lib/types";

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadDocuments = async () => {
    try {
      setLoading(true);
      const result = await getDocuments();
      setDocuments(result.documents);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load documents."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDocuments();
  }, []);

  const handleDelete = async (id: number, filename: string) => {
    
    if (!window.confirm(`Are you sure you want to delete "${filename}"? This will also remove all its chunks and embeddings.`)) {
      return;
    }

    try {
      setDeletingId(id);
      setError(null);
      await deleteDocument(id);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to delete document.";
      setError(msg);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AuthGuard>
      <section className="mx-auto mt-6 max-w-4xl">
        <div className="rounded-3xl bg-card p-6 shadow-soft">
          <p className="text-xs uppercase tracking-wide text-mute">Library</p>
          <h1 className="mt-1 text-2xl font-semibold text-ink">Your Documents</h1>
          <p className="mt-1 text-sm text-mute">
            Browse uploaded documents and start a chat session.
          </p>

          {loading && (
            <div className="mt-8">
              <Loader label="Loading documents..." />
            </div>
          )}

          {error && <p className="mt-6 text-sm text-bad">{error}</p>}

          {!loading && !error && documents.length === 0 && (
            <div className="mt-8 rounded-2xl border-2 border-dashed border-line p-8 text-center">
              <p className="text-sm text-mute">No documents yet.</p>
              <Link
                href="/"
                className="mt-3 inline-block rounded-xl bg-accent px-5 py-2 text-sm font-medium text-onacc transition hover:brightness-110"
              >
                Upload your first PDF
              </Link>
            </div>
          )}

          {!loading && documents.length > 0 && (
            <div className="mt-6 space-y-3">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between rounded-2xl border border-line bg-bg2 px-5 py-4 transition hover:border-accent hover:shadow-sm"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{doc.filename}</p>
                    <p className="mt-0.5 text-xs text-mute">
                      {doc.chunk_count} passages indexed &middot;{" "}
                      {new Date(doc.created_at).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <div className="ml-4 flex shrink-0 items-center gap-2">
                    <Link
                      href={`/chat/doc?id=${doc.id}`}
                      className="rounded-xl bg-accent px-4 py-2 text-sm font-medium text-onacc transition hover:brightness-110"
                    >
                      Chat
                    </Link>
                    <button
                      onClick={() => handleDelete(doc.id, doc.filename)}
                      disabled={deletingId === doc.id}
                      className="rounded-xl border border-bad/40 bg-bad/10 px-4 py-2 text-sm font-medium text-bad transition hover:bg-bad/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {deletingId === doc.id ? "..." : "Delete"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </AuthGuard>
  );
}
