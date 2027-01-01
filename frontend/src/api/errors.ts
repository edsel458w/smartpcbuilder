import type { z } from "zod";
import { errorResponseSchema } from "./schemas";

export type ApiErrorKind =
  /** Server menjawab non-2xx; bedakan lewat `status`. */
  | "HTTP"
  | "NETWORK_ERROR"
  | "TIMEOUT"
  /** Jawaban diterima, tetapi bukan JSON atau tidak sesuai kontrak. */
  | "INVALID_RESPONSE"
  /** Input ditolak sebelum dikirim; bentuk `details` sama dengan 422. */
  | "INVALID_REQUEST"
  | "FIXTURE_NOT_FOUND"
  | "UNKNOWN";

export interface ErrorDetail {
  field?: string;
  message: string;
}

interface ApiErrorOptions {
  status?: number;
  code?: string;
  details?: ErrorDetail[];
  requestId?: string;
  cause?: unknown;
}

/** Kegagalan transport atau protokol. Konflik CP dan DATA_INCOMPLETE adalah RunView, bukan ini. */
export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | null;
  readonly code: string | null;
  readonly details: ErrorDetail[];
  readonly requestId: string | null;

  /** `message` ditulis untuk pengguna. */
  constructor(
    kind: ApiErrorKind,
    message: string,
    options: ApiErrorOptions = {},
  ) {
    super(message, { cause: options.cause });
    this.name = "ApiError";
    this.kind = kind;
    this.status = options.status ?? null;
    this.code = options.code ?? null;
    this.details = options.details ?? [];
    this.requestId = options.requestId ?? null;
  }

  /** Gangguan sementara yang mungkin berhasil bila GET yang sama diulang. */
  get retryable(): boolean {
    return (
      this.kind === "NETWORK_ERROR" ||
      this.kind === "TIMEOUT" ||
      (this.status !== null && (this.status >= 500 || this.status === 429))
    );
  }
}

const STATUS_MESSAGES: Record<number, string> = {
  400: "Permintaan tidak dapat dibaca server.",
  401: "Autentikasi diperlukan.",
  403: "Anda tidak memiliki akses untuk tindakan ini.",
  404: "Data tidak ditemukan.",
  409: "Data berbenturan dengan versi di server. Muat ulang lalu periksa kembali.",
  413: "Data yang dikirim terlalu besar.",
  422: "Input tidak valid.",
  429: "Terlalu banyak permintaan. Coba lagi sebentar.",
};

/** Ubah jawaban non-2xx menjadi ApiError; body di luar kontrak diabaikan, bukan ditampilkan. */
export function httpError(status: number, body: unknown): ApiError {
  const envelope = errorResponseSchema.safeParse(body).data?.error;
  const fallback =
    STATUS_MESSAGES[status] ?? `Permintaan gagal (HTTP ${status}).`;
  return new ApiError(
    "HTTP",
    // Pesan 5xx dari server bisa memuat detail internal.
    status >= 500
      ? "Server sedang bermasalah. Coba lagi."
      : (envelope?.message ?? fallback),
    {
      status,
      code: envelope?.code,
      details: envelope?.details,
      requestId: envelope?.request_id,
    },
  );
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  return new ApiError("UNKNOWN", "Terjadi kesalahan yang tidak terduga.", {
    cause: error,
  });
}

const toDetails = (error: z.ZodError): ErrorDetail[] =>
  error.issues.map(({ path, message }) => ({ field: path.join("."), message }));

export function parseRequest<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  throw new ApiError("INVALID_REQUEST", "Input tidak valid.", {
    details: toDetails(result.error),
    cause: result.error,
  });
}

export function invalidResponse(
  details: ErrorDetail[],
  cause?: unknown,
): ApiError {
  return new ApiError(
    "INVALID_RESPONSE",
    "Data yang diterima tidak sesuai kontrak API.",
    {
      details,
      cause,
    },
  );
}

export function parseResponse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  throw invalidResponse(toDetails(result.error), result.error);
}
