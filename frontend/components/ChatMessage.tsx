"use client";

import { useState } from "react";

function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
        part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
          <strong key={i}>{part.slice(2, -2)}</strong>
        ) : (
          <span key={i}>{part.replace(/^\* /gm, "• ")}</span>
        )
      )}
    </>
  );
}

type ChatRole = "user" | "assistant";

interface ChatMessageProps {
  role: ChatRole;
  content: string;
  citations?: { id: number; chunk_index?: number; content: string }[];
}

export default function ChatMessage({ role, content, citations }: ChatMessageProps) {
  const [open, setOpen] = useState<number | null>(null);

  if (role === "user") {
    return (
      <div className="flex justify-end">
        <p className="max-w-[80%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-ink px-4 py-2.5 text-sm text-card">
          {content}
        </p>
      </div>
    );
  }

  const cites = (citations ?? []).slice(0, 4);
  return (
    <div className="max-w-[88%]">
      <p className="whitespace-pre-wrap font-serif text-[17px] leading-relaxed text-ink"><Rich text={content} /></p>
      {cites.length > 0 && (
        <div className="mt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs uppercase tracking-wide text-mute">Sources</span>
            {cites.map((c, i) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setOpen(open === i ? null : i)}
                className={`h-6 min-w-6 rounded-full border px-2 text-xs font-semibold transition ${
                  open === i
                    ? "border-accent bg-accent text-onacc"
                    : "border-line bg-card text-accent hover:border-accent"
                }`}
              >
                {i + 1}
              </button>
            ))}
          </div>
          {open !== null && cites[open] && (
            <blockquote className="mt-2 rounded-lg border-l-4 border-accent bg-card px-4 py-3 text-sm italic leading-relaxed text-mute">
              {cites[open].content}
            </blockquote>
          )}
        </div>
      )}
    </div>
  );
}
