"use client";

import { useEffect } from "react";

/**
 * Tab-close/refresh unsaved-changes guard (§26).
 *
 * Covers ONLY the beforeunload case: closing the tab, the window, or a full
 * page refresh. App Router client-side navigations do NOT fire beforeunload,
 * so leaving the editor via an in-app link/back-button is NOT caught by this
 * hook — the full navigation-away guard is a follow-up built on Next's
 * navigation-blocking APIs once the App Router release in use is confirmed.
 *
 * Note: modern browsers ignore `returnValue`'s custom copy and display their
 * own generic "unsaved changes" dialog; the message is passed through because
 * the browser may still honor it and legacy engines read it.
 */
export function useUnsavedChangesGuard(isDirty: boolean, message: string) {
  useEffect(() => {
    function handler(e: BeforeUnloadEvent) {
      if (!isDirty) return;
      e.preventDefault();
      e.returnValue = message;
    }

    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty, message]);
}