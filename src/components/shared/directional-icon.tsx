import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface DirectionalIconProps {
  icon: LucideIcon;
  className?: string;
  /** Flip horizontally under RTL so the arrow points along reading direction. */
  flip?: boolean;
}

/** Wrapper for chevrons/arrows drawn assuming LTR — mirrors them in RTL. */
export function DirectionalIcon({
  icon: Icon,
  className,
  flip = true,
}: DirectionalIconProps) {
  return (
    <Icon aria-hidden className={cn(flip && "rtl:-scale-x-100", className)} />
  );
}
