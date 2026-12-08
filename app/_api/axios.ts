import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import type {
  MessageResponse,
  ValidationErrorResponse,
  ValidationFieldErrors,
} from "./types";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3000";

const AUTH_TOKEN_STORAGE_KEY = "inventory_admin_token";
const AUTH_EMAIL_STORAGE_KEY = "inventory_admin_email";

let inMemoryToken: string | null = null;
let sessionExpired = false;

export const SESSION_EXPIRED_EVENT = "inventory:session-expired";

/**
 * Retrieves the stored JWT bearer token (in-memory first, then localStorage in browser).
 */
export function getAuthToken(): string | null {
  if (inMemoryToken) {
    return inMemoryToken;
  }

  if (typeof window !== "undefined") {
    try {
      const stored = window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
      if (stored) {
        inMemoryToken = stored;
        return stored;
      }
    } catch {
      // Ignore storage access errors in restricted browser contexts.
    }
  }

  return null;
}

/**
 * Persists or clears the admin JWT bearer token.
 */
export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
  if (token) sessionExpired = false;

  if (typeof window !== "undefined") {
    try {
      if (token) {
        window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
      } else {
        window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
      }
    } catch {
      // Ignore storage access errors in restricted browser contexts.
    }
  }
}

/**
 * Clears the stored admin JWT bearer token.
 */
export function clearAuthToken(): void {
  setAuthToken(null);
}

/**
 * Persists or clears the admin email.
 */
export function setAdminEmail(email: string | null): void {
  if (typeof window !== "undefined") {
    try {
      if (email) {
        window.localStorage.setItem(AUTH_EMAIL_STORAGE_KEY, email);
      } else {
        window.localStorage.removeItem(AUTH_EMAIL_STORAGE_KEY);
      }
    } catch {
      // Ignore storage access errors in restricted browser contexts.
    }
  }
}

/**
 * Normalized API error class carrying HTTP status and field-level validation errors.
 */
export class ApiError extends Error {
  readonly status?: number;
  readonly errors?: ValidationFieldErrors;
  readonly isValidationError: boolean;
  readonly raw?: unknown;

  constructor(
    message: string,
    options?: {
      status?: number;
      errors?: ValidationFieldErrors;
      isValidationError?: boolean;
      raw?: unknown;
    }
  ) {
    super(message);
    this.name = "ApiError";
    this.status = options?.status;
    this.errors = options?.errors;
    this.isValidationError = options?.isValidationError ?? false;
    this.raw = options?.raw;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function isValidationErrorResponse(
  data: unknown
): data is ValidationErrorResponse {
  if (!isRecord(data)) return false;
  if (typeof data.message !== "string") return false;
  if (!isRecord(data.errors)) return false;

  return Object.values(data.errors).every(
    (messages) =>
      Array.isArray(messages) &&
      messages.every((item) => typeof item === "string")
  );
}

function isMessageResponse(data: unknown): data is MessageResponse {
  return isRecord(data) && typeof data.message === "string";
}

/**
 * Parses any Axios/network/validation error into a consistent ApiError instance.
 */
export function parseApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<unknown>;
    const status = axiosError.response?.status;
    const data = axiosError.response?.data;

    if (
      (status === 400 || status === 422 || isValidationErrorResponse(data)) &&
      isValidationErrorResponse(data)
    ) {
      return new ApiError(data.message || "Validation failed", {
        status,
        errors: data.errors,
        isValidationError: true,
        raw: error,
      });
    }

    if (isMessageResponse(data)) {
      return new ApiError(data.message, {
        status,
        isValidationError: status === 400 || status === 422,
        raw: error,
      });
    }

    return new ApiError(
      axiosError.message || "An unexpected API error occurred",
      {
        status,
        raw: error,
      }
    );
  }

  if (error instanceof Error) {
    return new ApiError(error.message, { raw: error });
  }

  return new ApiError("An unknown error occurred", { raw: error });
}

function handleUnauthorizedResponse(error: AxiosError<unknown>): void {
  if (
    error.response?.status !== 401 ||
    error.config?.url?.includes("/api/v1/admin/login") ||
    typeof window === "undefined"
  ) {
    return;
  }

  clearAuthToken();
  setAdminEmail(null);

  if (!sessionExpired) {
    sessionExpired = true;
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  }
}

export function isSessionExpired(): boolean {
  return sessionExpired;
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/**
 * Extracts all field-level validation error arrays from an error for form mapping.
 */
export function getFieldErrors(error: unknown): ValidationFieldErrors {
  const apiError = error instanceof ApiError ? error : parseApiError(error);
  return apiError.errors ?? {};
}

/**
 * Maps each invalid field name to its first validation error message.
 */
export function getFirstFieldErrors(error: unknown): Record<string, string> {
  const fieldErrors = getFieldErrors(error);
  const mapped: Record<string, string> = {};

  for (const [field, messages] of Object.entries(fieldErrors)) {
    if (messages.length > 0) {
      mapped[field] = messages[0];
    }
  }

  return mapped;
}

/**
 * Shared Axios instance configured with base URL, Bearer auth, and centralized error parsing.
 */
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  // Let the browser generate the multipart boundary for file uploads.
  if (typeof FormData !== "undefined" && config.data instanceof FormData) {
    config.headers.delete("Content-Type");
  }

  const token = getAuthToken();

  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error)) {
      handleUnauthorizedResponse(error);
    }

    return Promise.reject(parseApiError(error));
  }
);
