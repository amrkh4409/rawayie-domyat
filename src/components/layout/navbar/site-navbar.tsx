"use client";

import { usePathname } from "@/i18n/navigation";
import type { NavMode, NavbarVariant } from "./nav-config";
import { CapsuleNavbar } from "./variants/capsule/capsule-navbar";
import { EditorialNavbar } from "./variants/editorial/editorial-navbar";
import { MinimalNavbar } from "./variants/minimal/minimal-navbar";

export interface SiteNavbarProps {
  variant?: NavbarVariant;
  mode?: NavMode;
}

/**
 * Unified Site Navbar — supports all 3 looks (Capsule, Editorial, Minimal)
 * and both modes (Public Site, Author Studio).
 *
 * In Phase 1, the variant is selected via props or preview controls.
 * In Phase 2, this becomes the single production navbar across public,
 * account, and studio layouts.
 */
export function SiteNavbar({
  variant = "capsule",
  mode = "site",
}: SiteNavbarProps) {
  const pathname = usePathname();
  const isMapRoute =
    pathname === "/map" ||
    pathname.startsWith("/map/") ||
    pathname === "/en/map" ||
    pathname.startsWith("/en/map/");

  // Completely remove navbar on map screen for an unobstructed full-screen map
  if (isMapRoute && mode === "site") {
    return null;
  }

  switch (variant) {
    case "editorial":
      return <EditorialNavbar mode={mode} />;
    case "minimal":
      return <MinimalNavbar mode={mode} />;
    case "capsule":
    default:
      return <CapsuleNavbar mode={mode} />;
  }
}

