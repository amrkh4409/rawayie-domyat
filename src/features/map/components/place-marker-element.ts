import type { PlaceFlatView } from "@/types/api/place";
import {
  type MarkerVisibilityResult,
  type MarkerRepresentation,
  evaluateMarkerVisibility,
} from "../utils/marker-visibility-engine";

const ICONS: Record<string, string> = {
  landmark: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
  hospital: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6v12"/><path d="M6 12h12"/></svg>`,
  school: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/></svg>`,
  "graduation-cap": `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/></svg>`,
  restaurant: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2v6a3 3 0 0 1-3 3 3 3 0 0 1-3-3V2"/><path d="M15 11v11"/><path d="M5 2v20"/><path d="M5 7h4a2 2 0 0 0 2-2V2H5z"/></svg>`,
  utensils: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2v6a3 3 0 0 1-3 3 3 3 0 0 1-3-3V2"/><path d="M15 11v11"/><path d="M5 2v20"/><path d="M5 7h4a2 2 0 0 0 2-2V2H5z"/></svg>`,
  armchair: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 9V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v3"/><path d="M3 16a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v2H7v-2a2 2 0 0 0-4 0Z"/><path d="M5 18v2"/><path d="M19 18v2"/></svg>`,
  furniture: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 9V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v3"/><path d="M3 16a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v2H7v-2a2 2 0 0 0-4 0Z"/><path d="M5 18v2"/><path d="M19 18v2"/></svg>`,
  bus: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><circle cx="15" cy="18" r="2"/></svg>`,
  building: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/></svg>`,
  default: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>`,
};

export function getCategorySvg(icon?: string | null): string {
  if (!icon) return ICONS.default;
  const key = icon.toLowerCase().trim();
  return ICONS[key] || ICONS.default;
}

function getMarkerDimensions(
  representation: MarkerRepresentation,
  showLabel: boolean,
): { width: string; height: string } {
  switch (representation) {
    case "circle":
      return { width: "18px", height: "18px" };
    case "small-marker":
      return { width: "24px", height: "30px" };
    case "default-marker":
      return { width: "36px", height: showLabel ? "62px" : "42px" };
  }
}

function renderMarkerInnerHtml(
  place: PlaceFlatView,
  color: string,
  iconSvg: string,
  representation: MarkerRepresentation,
  isSelected: boolean,
  showLabel: boolean,
): string {
  const name = place.name || "";

  if (representation === "circle") {
    return `
      <div class="relative flex items-center justify-center size-3.5 rounded-full border-2 border-white/90 dark:border-zinc-800 transition-all duration-200 group-hover:scale-135 shadow-none select-none" style="background-color: ${color};">
        <span class="size-1 rounded-full bg-white/95 pointer-events-none"></span>
        <!-- Hover Tooltip -->
        <div class="pointer-events-none absolute -top-7 start-1/2 -translate-x-1/2 whitespace-nowrap rounded-xl border border-white/20 dark:border-white/10 bg-background/90 dark:bg-zinc-900/90 px-2 py-0.5 text-[10px] font-bold text-foreground opacity-0 group-hover:opacity-100 transition-opacity duration-150 z-50 backdrop-blur-md">
          ${name}
        </div>
      </div>
    `;
  }

  if (representation === "small-marker") {
    return `
      <div class="relative flex flex-col items-center origin-bottom transition-transform duration-200 ease-out group-hover:scale-115 select-none">
        <!-- Hover Tooltip -->
        <div class="pointer-events-none absolute -top-7 start-1/2 -translate-x-1/2 whitespace-nowrap rounded-xl border border-white/20 dark:border-white/10 bg-background/90 dark:bg-zinc-900/90 px-2 py-0.5 text-[10px] font-bold text-foreground opacity-0 group-hover:opacity-100 transition-opacity duration-150 z-50 backdrop-blur-md">
          ${name}
        </div>
        <!-- Mini Pin Head -->
        <div class="relative flex items-center justify-center size-6 rounded-full border border-white/80 dark:border-zinc-800 text-white shadow-none" style="background-color: ${color};">
          <div class="size-3.5 flex items-center justify-center scale-75 pointer-events-none">
            ${iconSvg}
          </div>
        </div>
        <!-- Mini Pin Point -->
        <div class="size-2 -mt-1 rotate-45 border-r border-b border-white/80 dark:border-zinc-800 shadow-none pointer-events-none" style="background-color: ${color};"></div>
      </div>
    `;
  }

  // DEFAULT MARKER (Full Rawaya Pin)
  return `
    <div class="relative flex flex-col items-center origin-bottom transition-transform duration-200 ease-out select-none ${
      isSelected ? "scale-125" : "group-hover:scale-115"
    }">
      <!-- Hover Tooltip (shown when permanent label is off) -->
      ${
        !showLabel
          ? `<div class="pointer-events-none absolute -top-8 start-1/2 -translate-x-1/2 whitespace-nowrap rounded-xl border border-white/20 dark:border-white/10 bg-background/85 dark:bg-zinc-900/85 px-2.5 py-0.5 text-[11px] font-bold text-foreground dark:text-zinc-100 shadow-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 z-50 backdrop-blur-md">
              ${name}
            </div>`
          : ""
      }

      <!-- Marker Pin Head -->
      <div class="relative flex items-center justify-center size-9 rounded-full shadow-none border border-white/70 dark:border-zinc-800 transition-transform text-white" style="background-color: ${color};">
        ${
          isSelected
            ? `<span class="absolute -inset-2.5 rounded-full animate-ping opacity-60 pointer-events-none" style="background-color: ${color};"></span>`
            : ""
        }
        <div class="size-4 flex items-center justify-center pointer-events-none">
          ${iconSvg}
        </div>
      </div>

      <!-- Marker Pin Point -->
      <div class="size-2.5 -mt-1.5 rotate-45 border-r border-b border-white/70 dark:border-zinc-800 shadow-none pointer-events-none" style="background-color: ${color};"></div>
    </div>
    ${
      showLabel
        ? `<div class="pointer-events-none mt-1 whitespace-nowrap rounded-full border border-white/20 dark:border-white/10 bg-background/90 dark:bg-zinc-900/90 px-2 py-0.5 text-[10px] font-bold text-foreground shadow-none backdrop-blur-md transition-all duration-200">
            ${name}
          </div>`
        : ""
    }
  `;
}

/**
 * Updates an existing place marker DOM element in place with zero Mapbox recreation overhead.
 */
export function updatePlaceMarkerElement(
  container: HTMLElement,
  place: PlaceFlatView,
  visibility: MarkerVisibilityResult,
  isSelected: boolean,
): void {
  const currentRep = container.getAttribute("data-representation");
  const currentSel = container.getAttribute("data-selected") === "true";
  const currentShowLabel = container.getAttribute("data-show-label") === "true";
  const currentVisible = container.style.display !== "none";

  const nextVisible = visibility.visible;
  const nextRep = visibility.representation;
  const nextShowLabel = visibility.showLabel;

  if (
    currentRep === nextRep &&
    currentSel === isSelected &&
    currentShowLabel === nextShowLabel &&
    currentVisible === nextVisible
  ) {
    return;
  }

  container.setAttribute("data-representation", nextRep);
  container.setAttribute("data-selected", isSelected ? "true" : "false");
  container.setAttribute("data-show-label", nextShowLabel ? "true" : "false");
  container.style.display = nextVisible ? "flex" : "none";

  const zClass = isSelected ? "z-50" : nextRep === "circle" ? "z-10" : "z-20";
  container.className = `rawaya-map-marker group cursor-pointer select-none transition-all duration-200 ${zClass}`;

  const { width, height } = getMarkerDimensions(nextRep, nextShowLabel);
  container.style.width = width;
  container.style.height = height;

  const color = place.category?.color || "#0075ff";
  const iconSvg = getCategorySvg(place.category?.icon);

  container.innerHTML = renderMarkerInnerHtml(
    place,
    color,
    iconSvg,
    nextRep,
    isSelected,
    nextShowLabel,
  );
}

/**
 * Creates an interactive Mapbox place marker DOM element supporting progressive
 * zoom-based representations (circle, small-marker, default-marker).
 */
export function createPlaceMarkerElement(
  place: PlaceFlatView,
  isSelected: boolean,
  onClick: (place: PlaceFlatView) => void,
  visibility?: MarkerVisibilityResult,
): HTMLDivElement {
  const activeVis = visibility || evaluateMarkerVisibility(place, 13, { isSelected });

  const container = document.createElement("div");
  const zClass = isSelected ? "z-50" : activeVis.representation === "circle" ? "z-10" : "z-20";
  container.className = `rawaya-map-marker group cursor-pointer select-none transition-all duration-200 ${zClass}`;

  const { width, height } = getMarkerDimensions(activeVis.representation, activeVis.showLabel);
  container.style.width = width;
  container.style.height = height;
  container.style.display = activeVis.visible ? "flex" : "none";
  container.style.flexDirection = "column";
  container.style.alignItems = "center";
  container.style.justifyContent = "flex-end";

  container.setAttribute("role", "button");
  container.setAttribute("tabindex", "0");
  container.setAttribute("aria-label", place.name || "Rawaya place marker");
  container.setAttribute("data-place-id", place.id);
  container.setAttribute("data-representation", activeVis.representation);
  container.setAttribute("data-selected", isSelected ? "true" : "false");
  container.setAttribute("data-show-label", activeVis.showLabel ? "true" : "false");
  container.setAttribute("data-importance", activeVis.importance);

  const color = place.category?.color || "#0075ff";
  const iconSvg = getCategorySvg(place.category?.icon);

  container.innerHTML = renderMarkerInnerHtml(
    place,
    color,
    iconSvg,
    activeVis.representation,
    isSelected,
    activeVis.showLabel,
  );

  const handleClick = (e: MouseEvent) => {
    e.stopPropagation();
    onClick(place);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick(place);
    }
  };

  container.addEventListener("click", handleClick);
  container.addEventListener("keydown", handleKeyDown);

  return container;
}
