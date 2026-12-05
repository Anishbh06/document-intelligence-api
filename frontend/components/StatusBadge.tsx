import { JobStatus } from "@/lib/types";

const STATUS_STYLES: Record<JobStatus, string> = {
  pending: "bg-warn/15 text-warn",
  processing: "bg-accent/15 text-accent",
  completed: "bg-ok/15 text-ok",
  failed: "bg-bad/10 text-bad",
};

export default function StatusBadge({ status }: { status: JobStatus }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-medium capitalize ${STATUS_STYLES[status]}`}
    >
      {status}
    </span>
  );
}
