"use client";

import { useCallback, useEffect, useState } from "react";

import { usePathname } from "@/i18n/navigation";

/**
 * Shared open/close state for the mobile menu + header search.
 * - Opening one closes the other.
 * - Both close on route change, `Escape`, and when the viewport reaches `lg`.
 * - Optional body scroll lock for full-screen / card menus.
 */
export function useNavbarController({ lockScroll = false } = {}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpenState] = useState(false);
  const [searchOpen, setSearchOpenState] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);

  // Close everything on navigation (derived-state pattern, no effect needed).
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMenuOpenState(false);
    setSearchOpenState(false);
  }

  const setMenuOpen = useCallback((open: boolean) => {
    setMenuOpenState(open);
    if (open) setSearchOpenState(false);
  }, []);

  const setSearchOpen = useCallback((open: boolean) => {
    setSearchOpenState(open);
    if (open) setMenuOpenState(false);
  }, []);

  const toggleMenu = useCallback(() => {
    setMenuOpenState((prev) => !prev);
    setSearchOpenState(false);
  }, []);

  const closeMenu = useCallback(() => setMenuOpenState(false), []);

  useEffect(() => {
    if (!menuOpen) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpenState(false);
    };
    const media = window.matchMedia("(min-width: 1024px)");
    const onMedia = (event: MediaQueryListEvent) => {
      if (event.matches) setMenuOpenState(false);
    };

    document.addEventListener("keydown", onKey);
    media.addEventListener("change", onMedia);

    let restoreOverflow: string | null = null;
    if (lockScroll) {
      restoreOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", onKey);
      media.removeEventListener("change", onMedia);
      if (restoreOverflow !== null) {
        document.documentElement.style.overflow = restoreOverflow;
      }
    };
  }, [menuOpen, lockScroll]);

  return {
    menuOpen,
    setMenuOpen,
    toggleMenu,
    closeMenu,
    searchOpen,
    setSearchOpen,
  };
}

export type NavbarController = ReturnType<typeof useNavbarController>;

