"use client";

/**
 * «These are examples» — above every screen while the app still holds example rows, with the button that removes
 * them. The frame (Shell.tsx) shows it to the app's owner; a screen never has to place it.
 */
import { useTransition } from "react";

import { btnCard, Notice, useToast } from "@/apiway-kit/design-system";
import { removeExamples } from "@/lib/examples-actions";

export function ExamplesBar({ words }: { words: { title: string; text: string; remove: string; removed: string; failed: string } }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <Notice
      tone="info"
      className="mb-4"
      title={words.title}
      action={
        <button
          type="button"
          className={btnCard}
          disabled={pending}
          onClick={() =>
            start(async () => {
              try {
                await removeExamples();
                toast(words.removed);
              } catch {
                toast(words.failed, "error");
              }
            })
          }
        >
          {words.remove}
        </button>
      }
    >
      {words.text}
    </Notice>
  );
}
