"use client";

import { Check, Copy, Share2 } from "lucide-react";
import { useEffect, useState } from "react";

export function CopyLinkButton({
  path,
  label = "Compartir",
  title = "Timbo.",
  text,
}: {
  path: string;
  label?: string;
  title?: string;
  text?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    setCanShare(
      typeof navigator !== "undefined" && typeof navigator.share === "function",
    );
  }, []);

  async function handleClick() {
    const url = `${window.location.origin}${path}`;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title,
          ...(text ? { text } : {}),
          url,
        });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-line px-3 text-xs font-semibold transition-colors hover:bg-surface-raised"
    >
      {copied ? (
        <Check className="size-3.5 text-success" aria-hidden />
      ) : canShare ? (
        <Share2 className="size-3.5" aria-hidden />
      ) : (
        <Copy className="size-3.5" aria-hidden />
      )}
      {copied ? "Copiado" : label}
    </button>
  );
}
