// lib/api/transport.ts

import { apiFetch } from '@/lib/api/client';
import { normalizeList } from '@/lib/api/normalize';
import type {
  HubRoutesGroupView,
  QueryTransportRoutesParams,
  TransportRouteDetailView,
  TransportRouteFlatView,
} from '@/types/api/transport';
import type { NormalizedList, PaginatedStyleA } from '@/types/api/envelopes';
import type { Locale } from '@/types/api/enums';

/**
 * Public discovery list for transit routes.
 */
export async function getTransportRoutes(
  params: QueryTransportRoutesParams = {},
  serverHeaders?: Record<string, string>,
): Promise<NormalizedList<TransportRouteFlatView>> {
  const page = await apiFetch<PaginatedStyleA<TransportRouteFlatView>>('/transport/routes', {
    query: params as Record<string, string | number | boolean | undefined>,
    headers: serverHeaders,
  });

  return normalizeList(page);
}

/**
 * Single transit route detail by slug or CUID (includes GeoJSON geometry and ordered stops).
 */
export function getTransportRoute(
  slugOrId: string,
  locale?: Locale | string,
  serverHeaders?: Record<string, string>,
): Promise<TransportRouteDetailView> {
  return apiFetch<TransportRouteDetailView>(`/transport/routes/${slugOrId}`, {
    query: locale ? { locale } : undefined,
    headers: serverHeaders,
  });
}

/**
 * Get all routes associated with a transport hub (departures, arrivals, transits).
 */
export function getHubRoutes(
  hubPlaceIdOrSlug: string,
  locale?: Locale | string,
  serverHeaders?: Record<string, string>,
): Promise<HubRoutesGroupView> {
  return apiFetch<HubRoutesGroupView>(`/transport/hubs/${hubPlaceIdOrSlug}/routes`, {
    query: locale ? { locale } : undefined,
    headers: serverHeaders,
  });
}
