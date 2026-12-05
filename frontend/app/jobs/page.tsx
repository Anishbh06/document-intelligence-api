"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import Loader from "@/components/Loader";
import ProgressBar from "@/components/ProgressBar";
import StatusBadge from "@/components/StatusBadge";
import { getJob } from "@/lib/api";
import { JobResponse } from "@/lib/types";

function JobInner() {
  const router = useRouter();
  const jobId = useSearchParams().get("id") ?? "";

  const [job, setJob] = useState<JobResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    let mounted = true;

    const fetchJob = async () => {
      try {
        const current = await getJob(jobId);
        if (!mounted) return;
        setJob(current);
        setError(null);

        if (current.status === "completed") {
          router.replace(current.document_id ? `/chat/doc?id=${current.document_id}` : `/chat?job=${jobId}`);
        }
      } catch (err) {
        if (!mounted) return;
        setError(err instanceof Error ? err.message : "Could not load job.");
      }
    };

    void fetchJob();
    interval = setInterval(() => {
      void fetchJob();
    }, 2000);

    return () => {
      mounted = false;
      if (interval) clearInterval(interval);
    };
  }, [jobId, router]);

  const progressValue = useMemo(() => {
    if (!job) return 0;
    if (job.total_chunks > 0) {
      return Math.round((job.processed_chunks / job.total_chunks) * 100);
    }
    return job.progress;
  }, [job]);

  return (
    <section className="mx-auto mt-10 max-w-2xl rounded-3xl bg-card p-8 shadow-soft">
      <p className="text-sm font-medium text-mute">Processing</p>
      <h1 className="mt-2 text-2xl font-semibold text-ink">
        {job?.filename ?? "Your document"}
      </h1>

      {!job && !error && <div className="mt-6"><Loader label="Fetching job status..." /></div>}
      {error && <p className="mt-6 text-sm text-bad">{error}</p>}

      {job && (
        <div className="mt-6 space-y-5">
          <div className="flex items-center justify-between rounded-xl border border-line bg-bg2 px-4 py-3">
            <p className="text-sm text-mute">File: {job.filename}</p>
            <StatusBadge status={job.status} />
          </div>

          <ProgressBar value={progressValue} />

          <p className="text-sm text-mute">
            Chunks processed: {job.processed_chunks} / {job.total_chunks || "-"}
          </p>

          {job.status === "failed" && (
            <p className="rounded-xl bg-bad/10 p-3 text-sm text-bad">
              {job.error_message || "Processing failed. Please retry upload."}
            </p>
          )}
        </div>
      )}
    </section>
  );
}


export default function JobPage() {
  return (
    <Suspense fallback={null}>
      <JobInner />
    </Suspense>
  );
}
