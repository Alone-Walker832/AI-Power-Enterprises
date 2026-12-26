"use client";

import Link from "next/link";
import { useState } from "react";

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  const [copied, setCopied] = useState(false);

  const errorText =
    error instanceof Error
      ? (error.stack ?? error.message)
      : typeof error === "string"
        ? error
        : JSON.stringify(error);

  const handleCopyError = async () => {
    try {
      await navigator.clipboard.writeText(errorText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="relative flex min-h-[80vh] items-center justify-center overflow-hidden bg-background px-4 py-16">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,0,0,0.05),transparent_50%)]" />
      <div className="glass-card relative z-10 w-full max-w-lg rounded-3xl border border-destructive/30 bg-background/80 p-8 text-center shadow-2xl backdrop-blur-xl animate-in fade-in slide-in-from-bottom-6 duration-500">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10 text-3xl">
          ⚠️
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Unexpected Error</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Our systems encountered a technical issue. Please try again or contact support if the
          problem persists.
        </p>
        {process.env.NODE_ENV !== "production" && (
          <details className="mt-4 max-h-40 overflow-auto rounded-lg bg-muted/30 p-3 text-left text-xs font-mono">
            <summary className="cursor-pointer text-primary">View error details</summary>
            <pre className="mt-2 whitespace-pre-wrap text-destructive">{errorText}</pre>
          </details>
        )}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => {
              reset();
            }}
            className="inline-flex items-center rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition-all hover:bg-primary/90 hover:scale-105"
          >
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex items-center rounded-xl border border-input bg-background px-6 py-2.5 text-sm font-medium text-foreground transition-all hover:bg-accent hover:scale-105"
          >
            Go home
          </Link>
          {/* A stack trace is for developers only: visitors never get it. */}
          {process.env.NODE_ENV !== "production" && (
            <button
              onClick={handleCopyError}
              className="inline-flex items-center rounded-xl border border-input bg-background px-6 py-2.5 text-sm font-medium text-foreground transition-all hover:bg-accent hover:scale-105"
            >
              {copied ? "✓ Copied" : "Copy details"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
