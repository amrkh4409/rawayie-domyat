import type {
  Locale,
  PlaceMediaType,
  PlaceMediaProvider,
  PlaceSort,
  PlaceStatus,
} from "./enums";

export interface PlaceCategorySummary {
  id: string;
  slug: string;
  icon: string;
  color: string | null;
  name: string | null;
}

export interface PlaceMediaView {
  id: string;
  type: PlaceMediaType;
  provider: PlaceMediaProvider;
  url: string;
  thumbnailUrl: string | null;
  title: string | null;
  caption: string | null;
  sortOrder: number;
  metadata: Record<string, any> | null;
}

export interface PlaceFlatView {
  id: string;
  slug: string;
  status: PlaceStatus;
  latitude: number;
  longitude: number;
  phone: string | null;
  email: string | null;
  website: string | null;
  facebook: string | null;
  instagram: string | null;
  googleMapsUrl: string | null;
  openingHours: Record<string, any> | null;
  isFeatured: boolean;
  isVerified: boolean;
  viewCount: number;
  coverImageUrl: string | null;
  category: PlaceCategorySummary;
  name: string | null;
  shortDescription: string | null;
  address: string | null;
  isFallbackLocale: boolean;
  mediaCount: {
    images: number;
    videos: number;
  };
  distanceKm?: number;
  createdAt: string;
  updatedAt: string;
}

export interface PlaceDetailView extends PlaceFlatView {
  description: string | null;
  extraInfo: Record<string, any> | null;
  media: PlaceMediaView[];
}

export interface PlaceTranslationInput {
  locale: Locale;
  name: string;
  shortDescription?: string;
  description?: string;
  address?: string;
  extraInfo?: Record<string, any>;
}

export interface PlaceMediaInput {
  id?: string;
  type: PlaceMediaType;
  provider: PlaceMediaProvider;
  url: string;
  thumbnailUrl?: string;
  title?: string;
  caption?: string;
  sortOrder?: number;
  metadata?: Record<string, any>;
  mediaId?: string;
}

export interface CreatePlaceBody {
  slug?: string;
  status?: PlaceStatus;
  latitude: number;
  longitude: number;
  phone?: string;
  email?: string;
  website?: string;
  facebook?: string;
  instagram?: string;
  googleMapsUrl?: string;
  openingHours?: Record<string, any>;
  isFeatured?: boolean;
  isVerified?: boolean;
  categoryId: string;
  coverImageId?: string;
  translations: PlaceTranslationInput[];
  media?: PlaceMediaInput[];
}

export type UpdatePlaceBody = Partial<CreatePlaceBody>;

export interface PublicPlaceListParams {
  page?: number;
  limit?: number;
  categoryId?: string;
  search?: string;
  bounds?: string;
  near?: string;
  isFeatured?: boolean;
  sort?: PlaceSort;
  locale?: Locale;
}
