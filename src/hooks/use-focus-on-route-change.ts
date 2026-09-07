"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "@/i18n/navigation";

/**
 * Moves keyboard/screen-reader focus to the page's <h1> on client-side route
 * changes (M12 §32 accessibility requirement). Skips the initial render so
 * the browser's native focus behaviour isn't overridden on first load.
 */
export function useFocusOnRouteChange() {
  const pathname = usePathname();
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const timer = setTimeout(() => {
      const heading = document.querySelector("h1");
      if (heading) {
        if (!heading.hasAttribute("tabindex")) {
          heading.setAttribute("tabindex", "-1");
          heading.addEventListener(
            "blur",
            () => heading.removeAttribute("tabindex"),
            { once: true },
          );
        }
        heading.focus({ preventScroll: true });
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [pathname]);
}
