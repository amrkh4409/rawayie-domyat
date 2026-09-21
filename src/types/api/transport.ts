// types/api/transport.ts

import type { Locale } from './enums';

export type TransportType =
  | 'BUS'
  | 'MICROBUS'
  | 'TRAIN'
  | 'FERRY'
  | 'MINIBUS'
  | 'TAXI'
  | 'OTHER';

export type RouteStopType = 'ORIGIN' | 'REGULAR' | 'TRANSFER' | 'DESTINATION';

export interface PlacePointSummary {
  id: string;
  slug: string;
  name: string;
  latitude: number;
  longitude: number;
  categoryIcon?: string;
  categoryColor?: string | null;
}

export interface RouteStopView {
  id: string;
  sequence: number;
  stopType: RouteStopType;
  timeFromStartMinutes: number | null;
  fareFromOrigin: number | null;
  notes: string | null;
  place: PlacePointSummary;
}

export interface TransportRouteFlatView {
  id: string;
  slug: string;
  transportType: TransportType;
  status: string;
  name: string;
  description: string | null;
  scheduleInfo: string | null;
  via: string | null;
  distanceKm: number | null;
  durationMinutes: number | null;
  fare: number | null;
  currency: string;
  color: string | null;
  origin: PlacePointSummary;
  destination: PlacePointSummary;
  stopsCount: number;
  isFallbackLocale: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TransportRouteDetailView extends TransportRouteFlatView {
  geometry: {
    type: 'LineString';
    coordinates: [number, number][]; // [lng, lat]
  };
  stops: RouteStopView[];
}

export interface HubRoutesGroupView {
  hub: PlacePointSummary;
  departures: TransportRouteFlatView[];
  arrivals: TransportRouteFlatView[];
  transits: TransportRouteFlatView[];
}

export interface QueryTransportRoutesParams {
  transportType?: TransportType;
  hubId?: string;
  originId?: string;
  destinationId?: string;
  search?: string;
  locale?: Locale | string;
  page?: number;
  limit?: number;
}

export interface TransportRouteTranslationInput {
  locale: Locale;
  name: string;
  description?: string;
  scheduleInfo?: string;
  via?: string;
}

export interface RouteStopInput {
  placeId: string;
  sequence: number;
  stopType?: RouteStopType;
  timeFromStartMinutes?: number;
  fareFromOrigin?: number;
  notes?: string;
}

export interface CreateTransportRouteBody {
  slug?: string;
  transportType: TransportType;
  status?: 'PUBLISHED' | 'DRAFT' | 'ARCHIVED';
  originPlaceId: string;
  destinationPlaceId: string;
  geometry: {
    type: 'LineString';
    coordinates: [number, number][];
  };
  distanceKm?: number;
  durationMinutes?: number;
  fare?: number;
  currency?: string;
  color?: string;
  translations: TransportRouteTranslationInput[];
  stops?: RouteStopInput[];
}

export type UpdateTransportRouteBody = Partial<CreateTransportRouteBody>;

