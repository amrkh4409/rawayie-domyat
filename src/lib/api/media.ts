import { apiFetch } from "@/lib/api/client";
import {
  ApiError,
  MediaFileValidationError,
  NetworkError,
} from "@/lib/api/errors";
import type { MediaFileValidationCode } from "@/lib/api/errors";
import { getCsrfToken } from "@/lib/auth/csrf";
import { env } from "@/lib/utils/env";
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
 *
 * Supports optional `onProgress` callback for tracking real-time upload progress.
 */
export function uploadMedia(
  file: File,
  alt?: string,
  onProgress?: (percent: number) => void,
): Promise<MediaResponseDto> {
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("uploadMedia requires a non-empty file");
  }

  const invalid = validateMediaFile(file);
  if (invalid) throw new MediaFileValidationError(invalid);

  const form = new FormData();
  // Browser sets the multipart boundary — no Content-Type header (§10.1).
  form.append("file", file);

  // When onProgress callback is provided and in browser with XMLHttpRequest:
  if (
    typeof window !== "undefined" &&
    typeof XMLHttpRequest !== "undefined" &&
    onProgress
  ) {
    return new Promise<MediaResponseDto>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const query = alt ? `?alt=${encodeURIComponent(alt)}` : "";
      const base = env.serverApiUrl ?? env.apiUrl;
      xhr.open("POST", `${base}/media/upload${query}`);
      xhr.withCredentials = true;

      const csrfToken = getCsrfToken();
      if (csrfToken) {
        xhr.setRequestHeader("X-CSRF-Token", csrfToken);
      }

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total > 0) {
          const percent = Math.min(
            99,
            Math.round((event.loaded / event.total) * 100),
          );
          onProgress(percent);
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            onProgress(100);
            const body = JSON.parse(xhr.responseText);
            const data =
              body &&
              typeof body === "object" &&
              "success" in body &&
              (body as { success: unknown }).success === true &&
              "data" in body
                ? (body as { data: MediaResponseDto }).data
                : (body as MediaResponseDto);
            resolve(data);
          } catch {
            reject(new Error("Failed to parse upload response"));
          }
        } else {
          let message = xhr.statusText || `HTTP ${xhr.status}`;
          let error: string | undefined;
          let path: string | undefined;
          try {
            const body = JSON.parse(xhr.responseText);
            if (body && typeof body === "object" && "message" in body) {
              message = Array.isArray(body.message)
                ? body.message.join(", ")
                : (body.message ?? message);
              error = body.error;
              path = body.path;
            }
          } catch {
            // Keep statusText fallback
          }
          reject(new ApiError({ statusCode: xhr.status, message, error, path }));
        }
      };

      xhr.onerror = () => {
        reject(new NetworkError());
      };

      xhr.send(form);
    });
  }

  // Fallback: `alt` is a QUERY param on /media/upload, not a form field.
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

/**
 * §M4 — the authenticated user's OWN uploads (GET /media/mine), newest first.
 * Mirrors getMyArticles() → GET /articles/mine. Used by the studio media page
 * so authors never see other users' files (the public GET /media returns
 * everything). `serverHeaders` forwards the incoming request's Cookie header
 * on SSR — same pattern as the articles "mine" fetch (§2.1).
 */
export async function getMyMedia(
  params: MediaListParams = {},
  serverHeaders?: Record<string, string>,
): Promise<NormalizedList<MediaResponseDto>> {
  const validated = mediaListParamsSchema.parse(params);
  const page = await apiFetch<PaginatedStyleA<MediaResponseDto>>("/media/mine", {
    query: validated,
    headers: serverHeaders,
  });

  return normalizeList(page);
}

export function deleteMedia(id: string) {
  return apiFetch<void>(`/media/${id}`, { method: "DELETE" });
}
