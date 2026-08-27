/**
 * Named exactly as the backend DTO spells it — `mimetype` (lowercase t),
 * NOT `mimeType` (§39.14). width/height are ORIGINAL pre-resize dimensions
 * (§39.16) — treat as aspect-ratio hints, not served-WebP intrinsics.
 */
export interface MediaResponseDto {
  id: string;
  url: string;
  mimetype: string;
  size: number;
  width: number | null;
  height: number | null;
  alt?: string;
  uploadedByName: string;
  createdAt: string;
}

/** Backend accepts only page/limit here (lenient parsing — §39.13). */
export interface MediaListParams {
  page?: number;
  limit?: number;
}
