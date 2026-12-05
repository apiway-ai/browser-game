"use client";

/** When a page crashes in the browser: a calm message, and the error goes to the owner's "Fix" list. */
import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    void fetch("/api/apiway/error", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: error.message, stack: error.stack ?? "", path: window.location.pathname }),
    }).catch(() => {});
  }, [error]);
  return (
    <html>
      <body style={{ fontFamily: "system-ui", padding: "64px 24px", textAlign: "center", color: "#333" }}>
        <p>Something went wrong on this page.</p>
        <button type="button" onClick={reset} style={{ marginTop: 16, padding: "8px 16px", borderRadius: 999, border: "1px solid #ddd", background: "#fff" }}>
          Try again
        </button>
      </body>
    </html>
  );
}
