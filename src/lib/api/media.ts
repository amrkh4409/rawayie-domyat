import { apiFetch } from "@/lib/api/client";
import { normalizeList } from "@/lib/api/normalize";
import { mediaListParamsSchema } from "@/lib/api/schemas";
import type {
  NormalizedList,
  PaginatedStyleA,
} from "@/types/api/envelopes";
import type { MediaListParams, MediaResponseDto } from "@/types/api/media";

/**
 * §39.12 — never submit an upload without a file (backend 500s on missing
 * part instead of 400). Callers must disable submit until a file is chosen;
 * this guard makes it impossible to bypass accidentally.
 */
export function uploadMedia(file: File, alt?: string) {
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("uploadMedia requires a non-empty file");
  }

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
