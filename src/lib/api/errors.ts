import type { ApiErrorBody } from "@/types/api/envelopes";

/** Normalized error shape every caller branches on. */
export class ApiError extends Error {
  readonly statusCode: number;
  /** Backend `error` field (exception class name) when present. */
  readonly error?: string;
  readonly path?: string;

  constructor(params: {
    statusCode: number;
    message: string;
    error?: string;
    path?: string;
  }) {
    super(params.message);
    this.name = "ApiError";
    this.statusCode = params.statusCode;
    this.error = params.error;
    this.path = params.path;
  }

  static fromBody(body: ApiErrorBody): ApiError {
    return new ApiError({
      statusCode: body.statusCode,
      message: body.message,
      error: body.error,
      path: body.path,
    });
  }
}

/**
 * Thrown when a 401 survived the automatic refresh+retry — the session is
 * definitively gone. Callers (or a top-level boundary) redirect to login
 * with ?next=<current path> instead of showing an inline error (§10.1).
 */
export class SessionExpiredError extends ApiError {
  constructor() {
    super({
      statusCode: 401,
      message: "Session expired",
    });
    this.name = "SessionExpiredError";
  }
}

/**
 * No HTTP response at all — server unreachable, DNS failure, CORS rejection,
 * or the user is offline. statusCode 0 lets callers distinguish this from
 * any real backend response (§10.1).
 */
export class NetworkError extends ApiError {
  constructor() {
    super({
      statusCode: 0,
      message: "Network error — could not reach the server",
      error: "NetworkError",
    });
    this.name = "NetworkError";
  }
}

export function isApiError(value: unknown): value is ApiError {
  return value instanceof ApiError;
}

export type MediaFileValidationCode = "unsupportedType" | "tooLarge";

/**
 * Client-side upload pre-validation failed (§24/§39.12). Raised before any
 * request is sent so callers can map the code to copy (e.g. "File is larger
 * than 5MB") and never hit the backend's missing-file 500 (§39.12).
 */
export class MediaFileValidationError extends Error {
  readonly code: MediaFileValidationCode;

  constructor(code: MediaFileValidationCode) {
    super(
      code === "unsupportedType"
        ? "Unsupported file type — expected an image"
        : "File exceeds the maximum size",
    );
    this.name = "MediaFileValidationError";
    this.code = code;
  }
}
