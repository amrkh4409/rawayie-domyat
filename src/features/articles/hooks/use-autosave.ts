"use client";

import { useEffect, useRef, useState } from "react";

import { updateArticle } from "@/lib/api/articles";
import type { UpdateArticleBody } from "@/types/api/article";

export type AutosaveStatus = "idle" | "saving" | "saved";

/**
 * Debounced PATCH autosave (§20) — there is no dedicated autosave endpoint,
 * so this is a plain debounced updateArticle. Fires ~25s after the LAST
 * content change (not after the first one), and failures are silent by
 * design — the manual Save button surfaces real errors, an autosave must
 * never interrupt the writer with an alert.
 *
 * The returned status is derived, never stored: idling whenever the payload
 * differs from what was last saved, "saving" only while a PATCH is in flight,
 * "saved" only when the content matches the last successful save. This keeps
 * the indicator truthful across re-renders (keystrokes, save echoes, etc.)
 * without any effect-driven setState.
 *
 * Debounce anchor: a JSON signature of the payload, not the getPayload
 * identity. The editor re-renders with a fresh closure on every keystroke and
 * after every hook-internal state flip — keying the effect on the closure
 * would re-arm the timer on those echo re-renders too, wiping saving/saved
 * straight to idle and firing spurious PATCHes. Only a genuine content change
 * re-arms.
 */
export function useAutosave(
  articleId: string,
  getPayload: () => UpdateArticleBody,
  isDirty: boolean,
): AutosaveStatus {
  const [inFlight, setInFlight] = useState(false);
  const [lastSavedSignature, setLastSavedSignature] = useState<string | null>(
    null,
  );
  const payloadRef = useRef(getPayload);

  const signature = isDirty ? JSON.stringify(getPayload()) : null;
  const armedSignature = useRef<string | null>(null);

  // Keep the freshest payload where the fire callback can read it. Written in
  // an effect (not render) so the compiler's ref rules are satisfied — the
  // value is only consumed by the debounced timer callback.
  useEffect(() => {
    payloadRef.current = getPayload;
  });

  useEffect(() => {
    if (signature === null || signature === armedSignature.current) {
      // clean form, or an echo render with unchanged content — never re-arm
      return;
    }
    armedSignature.current = signature;

    const timer = setTimeout(() => {
      setInFlight(true);
      void updateArticle(articleId, payloadRef.current()).then(
        () => {
          setInFlight(false);
          setLastSavedSignature(signature);
        },
        () => setInFlight(false),
      );
    }, 25_000);

    return () => clearTimeout(timer);
  }, [signature, articleId]);

  if (inFlight) return "saving";
  if (signature !== null && lastSavedSignature === signature) return "saved";
  return "idle";
}