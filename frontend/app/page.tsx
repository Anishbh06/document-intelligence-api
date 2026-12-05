"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import ApiLog from "@/components/ApiLog";
import AuthGuard from "@/components/AuthGuard";
import FileUpload from "@/components/FileUpload";
import Loader from "@/components/Loader";
import { uploadPdf } from "@/lib/api";

export default function UploadPage() {
  const router = useRouter();
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [jobId, setJobId] = useState<number | null>(null);

  const handleUpload = async (file: File) => {
    try {
      setError(null);
      setIsUploading(true);
      const response = await uploadPdf(file);
      setJobId(response.job.id);
      router.push(`/jobs?id=${response.job.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleSample = async () => {
    const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
    const blob = await (await fetch(`${base}/sample-leave-policy.pdf`)).blob();
    await handleUpload(new File([blob], "sample-leave-policy.pdf", { type: "application/pdf" }));
  };

  return (
    <AuthGuard>
      <section className="mx-auto mt-6 max-w-2xl rounded-3xl border border-line bg-card p-8 shadow-soft">
        <p className="text-sm font-medium text-mute">Document Intelligence</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">
          Upload your PDF
        </h1>
        <p className="mt-2 text-sm text-mute">
          Drop a document to start background processing and semantic indexing.
        </p>

        <div className="mt-8">
          <FileUpload onSelectFile={handleUpload} disabled={isUploading} />
        </div>

        <button
          type="button"
          onClick={handleSample}
          disabled={isUploading}
          className="mt-4 text-sm font-medium text-accent underline-offset-2 hover:underline disabled:opacity-50"
        >
          No PDF handy? Use a sample document
        </button>

        <ol className="mt-8 grid gap-3 border-t border-line pt-6 text-sm sm:grid-cols-3">
          {[
            ["1", "Upload", "A PDF is split into passages."],
            ["2", "Index", "Each passage becomes a vector in pgvector."],
            ["3", "Ask", "Answers quote the passages they used."],
          ].map(([n, t, d]) => (
            <li key={n} className="rounded-xl bg-bg2 p-4">
              <span className="mb-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-accent/15 text-xs font-semibold text-accent">
                {n}
              </span>
              <p className="font-medium text-ink">{t}</p>
              <p className="mt-1 text-mute">{d}</p>
            </li>
          ))}
        </ol>

        <div className="mt-4 min-h-6">
          {isUploading && <Loader label="Uploading and creating job..." />}
          {!isUploading && jobId && (
            <p className="text-sm text-mute">Upload received. Opening the processing view...</p>
          )}
          {error && <p className="text-sm text-bad">{error}</p>}
        </div>
      </section>
      <ApiLog className="mx-auto mt-5 max-w-2xl" />
    </AuthGuard>
  );
}
