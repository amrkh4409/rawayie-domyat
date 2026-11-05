import Image from "next/image";
import { cn } from "@/lib/utils";

export type BrandLogoSize = "xs" | "sm" | "md" | "lg" | "hero";

export interface BrandLogoProps {
  size?: BrandLogoSize;
  className?: string;
  imageClassName?: string;
  priority?: boolean;
  alt?: string;
}

const SIZE_MAP: Record<BrandLogoSize, { width: number; height: number; wrapperClass: string }> = {
  xs: { width: 28, height: 23, wrapperClass: "size-6" },
  sm: { width: 36, height: 30, wrapperClass: "size-8" },
  md: { width: 44, height: 36, wrapperClass: "size-9" },
  lg: { width: 56, height: 46, wrapperClass: "w-11 h-auto" },
  hero: { width: 417, height: 345, wrapperClass: "w-full max-w-xs sm:max-w-sm h-auto" },
};

export function BrandLogo({
  size = "md",
  className,
  imageClassName,
  priority = false,
  alt = "روائع دمياط",
}: BrandLogoProps) {
  const config = SIZE_MAP[size];

  return (
    <span
      className={cn(
        "relative inline-flex items-center justify-center shrink-0",
        config.wrapperClass,
        className,
      )}
    >
      {/* Light Theme Logo (Vibrant Navy to Mediterranean Blue) */}
      <Image
        src="/logo.svg"
        alt={alt}
        width={config.width}
        height={config.height}
        priority={priority}
        className={cn("w-full h-full object-contain dark:hidden", imageClassName)}
      />

      {/* Dark Theme Logo (Luminous Frosted Silver/White) */}
      <Image
        src="/logo-dark.svg"
        alt={alt}
        width={config.width}
        height={config.height}
        priority={priority}
        className={cn("w-full h-full object-contain hidden dark:block", imageClassName)}
      />
    </span>
  );
}

