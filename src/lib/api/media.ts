import { apiFetch } from "@/lib/api/client";
import { MediaFileValidationError } from "@/lib/api/errors";
import type { MediaFileValidationCode } from "@/lib/api/errors";
import { normalizeList } from "@/lib/api/normalize";
import { mediaListParamsSchema } from "@/lib/api/schemas";
import type {
  NormalizedList,
  PaginatedStyleA,
} from "@/types/api/envelopes";
import type { MediaListParams, MediaResponseDto } from "@/types/api/media";

/** Backend allow-list (media.service.ts): JPEG/PNG/WebP. */
export const ALLOWED_MEDIA_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

/** 5MB, mirrors the backend's FileInterceptor `fileSize` limit (§24). */
export const MAX_MEDIA_SIZE_BYTES = 5 * 1024 * 1024;

/**
 * §24 — client-side pre-check so invalid uploads never reach the network
 * (the backend has no friendly error for these; missing `file` even 500s,
 * §39.12). Returns an error key, or null when the file is acceptable.
 * The backend remains authoritative (it also sniffs magic bytes and re-encodes
 * to webp), so this is a feedback-speed gate, not a security boundary.
 */
export function validateMediaFile(
  file: File,
): MediaFileValidationCode | null {
  if (!ALLOWED_MEDIA_TYPES.includes(file.type as (typeof ALLOWED_MEDIA_TYPES)[number])) {
    return "unsupportedType";
  }
  if (file.size > MAX_MEDIA_SIZE_BYTES) {
    return "tooLarge";
  }
  return null;
}

/**
 * §39.12 — never submit an upload without a file (backend 500s on missing
 * part instead of 400) and never send an invalid one. Callers must disable
 * submit until a file is chosen + validated; the throws here make it
 * impossible to bypass accidentally. `code` lets UIs map to copy.
 */
export function uploadMedia(file: File, alt?: string) {
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("uploadMedia requires a non-empty file");
  }

  const invalid = validateMediaFile(file);
  if (invalid) throw new MediaFileValidationError(invalid);

  const form = new FormData();
  // Browser sets the multipart boundary — no Content-Type header (§10.1).
  form.append("file", file);

  // `alt` is a QUERY param on /media/upload, not a form field.
  return apiFetch<MediaResponseDto>("/media/upload", {
    method: "POST",
    body: form,
    query: alt ? { alt } : undefined,
  });
}

/** Params coerced/validated through Zod — lenient backend parsing can 500
 * on non-numeric page/limit (§39.13). */
export async function getMedia(
  params: MediaListParams = {},
): Promise<NormalizedList<MediaResponseDto>> {
  const validated = mediaListParamsSchema.parse(params);
  const page = await apiFetch<PaginatedStyleA<MediaResponseDto>>("/media", {
    query: validated,
  });

  return normalizeList(page);
}

export function getMediaById(id: string) {
  return apiFetch<MediaResponseDto>(`/media/${id}`);
}

export function deleteMedia(id: string) {
  return apiFetch<void>(`/media/${id}`, { method: "DELETE" });
}
