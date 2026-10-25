import {
  Anchor,
  Armchair,
  Bed,
  BookOpen,
  Building2,
  Bus,
  Cake,
  Camera,
  Coffee,
  Compass,
  Factory,
  Fish,
  GraduationCap,
  HeartPulse,
  Hospital,
  Hotel,
  Landmark,
  MapPin,
  Navigation,
  Palmtree,
  ShoppingBag,
  Sparkles,
  Stethoscope,
  Store,
  TreePine,
  Utensils,
  Waves,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export const ICON_MAP: Record<string, LucideIcon> = {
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
  "shopping-bag": ShoppingBag,
  store: Store,
  sparkles: Sparkles,
  factory: Factory,
  coffee: Coffee,
  cake: Cake,
  waves: Waves,
  anchor: Anchor,
  hotel: Hotel,
  bed: Bed,
  "heart-pulse": HeartPulse,
  stethoscope: Stethoscope,
  "book-open": BookOpen,
  palmtree: Palmtree,
  navigation: Navigation,
  "tree-pine": TreePine,
  fish: Fish,
  camera: Camera,
  "map-pin": MapPin,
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

