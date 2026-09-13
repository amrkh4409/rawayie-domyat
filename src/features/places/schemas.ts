import { z } from "zod";
import {
  CONTENT_LOCALES,
  PLACE_MEDIA_PROVIDERS,
  PLACE_MEDIA_TYPES,
  PLACE_STATUSES,
} from "@/types/api/enums";

export const placeTranslationSchema = z.object({
  locale: z.enum(CONTENT_LOCALES),
  name: z.string().min(1, "Name is required").max(200),
  shortDescription: z.string().max(500).optional(),
  description: z.string().optional(),
  address: z.string().max(300).optional(),
  extraInfo: z.record(z.string(), z.any()).optional(),
});

export const placeMediaSchema = z.object({
  id: z.string().optional(),
  type: z.enum(PLACE_MEDIA_TYPES),
  provider: z.enum(PLACE_MEDIA_PROVIDERS),
  url: z.string().min(1, "URL is required"),
  thumbnailUrl: z.string().optional(),
  title: z.string().max(200).optional(),
  caption: z.string().max(500).optional(),
  sortOrder: z.number().int().min(0).default(0),
  metadata: z.record(z.string(), z.any()).optional(),
  mediaId: z.string().optional(),
});

export const placeFormSchema = z.object({
  slug: z.string().max(100).optional(),
  status: z.enum(PLACE_STATUSES).default("PUBLISHED"),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  phone: z.string().max(50).optional(),
  email: z.string().email().optional().or(z.literal("")),
  website: z.string().url().optional().or(z.literal("")),
  facebook: z.string().optional(),
  instagram: z.string().optional(),
  googleMapsUrl: z.string().url().optional().or(z.literal("")),
  openingHours: z.record(z.string(), z.any()).optional(),
  isFeatured: z.boolean().default(false),
  isVerified: z.boolean().default(false),
  categoryId: z.string().min(1, "Category is required"),
  coverImageId: z.string().optional().nullable(),
  translations: z.array(placeTranslationSchema).min(1, "At least one translation is required"),
  media: z.array(placeMediaSchema).optional(),
});

export type PlaceFormValues = z.infer<typeof placeFormSchema>;
