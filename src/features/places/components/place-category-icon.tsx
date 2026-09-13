import {
  Armchair,
  Building2,
  Bus,
  Compass,
  GraduationCap,
  Hospital,
  Landmark,
  MapPin,
  Utensils,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

const ICON_MAP: Record<string, LucideIcon> = {
  landmark: Landmark,
  hospital: Hospital,
  "graduation-cap": GraduationCap,
  school: GraduationCap,
  armchair: Armchair,
  furniture: Armchair,
  utensils: Utensils,
  restaurant: Utensils,
  bus: Bus,
  transportation: Bus,
  building: Building2,
  compass: Compass,
};

export function PlaceCategoryIcon({
  icon,
  className,
}: {
  icon?: string | null;
  className?: string;
}) {
  const IconComponent = (icon && ICON_MAP[icon.toLowerCase()]) || MapPin;
  return <IconComponent className={className} aria-hidden />;
}
