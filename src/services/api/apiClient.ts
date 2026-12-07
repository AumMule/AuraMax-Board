import type { ApiErrorResponse } from './contracts';

export class ApiError extends Error {
  readonly status: number;
  readonly details?: unknown;
  readonly fieldErrors?: Record<string, string>;

  constructor(
    status: number,
    message: string,
    details?: unknown,
    fieldErrors?: Record<string, string>
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
    this.fieldErrors = fieldErrors;
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  skipAuth?: boolean;
}

const DEFAULT_BASE_URL =
  (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env?.VITE_API_BASE_URL ?? '';

function extractErrorInfo(
  statusText: string,
  details: unknown
): { message: string; fieldErrors?: Record<string, string> } {
  if (details && typeof details === 'object') {
    const err = details as Partial<ApiErrorResponse>;
    if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
      const firstFieldMsg = Object.values(err.fieldErrors)[0];
      return {
        message: firstFieldMsg || err.message || statusText || 'Validation failed',
        fieldErrors: err.fieldErrors,
      };
    }
    if (typeof err.message === 'string' && err.message.trim()) {
      return { message: err.message };
    }
  }
  return { message: statusText || 'API request failed' };
}

export class ApiClient {
  private readonly baseUrl: string;
  private tokenProvider: () => string | null = () => null;
  private unauthorizedHandler: (() => void) | null = null;

  constructor(baseUrl: string = DEFAULT_BASE_URL) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  setTokenProvider(provider: () => string | null): void {
    this.tokenProvider = provider;
  }

  setUnauthorizedHandler(handler: (() => void) | null): void {
    this.unauthorizedHandler = handler;
  }

  async request<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
    const { body, headers, skipAuth = false, ...rest } = options;
    const token = !skipAuth ? this.tokenProvider() : null;

    const mergedHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(headers as Record<string, string> | undefined),
    };

    if (token) {
      mergedHeaders.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${this.baseUrl}${path}`, {
      ...rest,
      headers: mergedHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      let details: unknown;
      const contentType = response.headers.get('content-type') ?? '';
      if (contentType.includes('application/json')) {
        details = await response.json().catch(() => undefined);
      } else {
        details = await response.text().catch(() => undefined);
      }

      if (response.status === 401 && !skipAuth && this.unauthorizedHandler) {
        this.unauthorizedHandler();
      }

      const { message, fieldErrors } = extractErrorInfo(response.statusText, details);
      throw new ApiError(response.status, message, details, fieldErrors);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  }

  get<T>(path: string, options?: ApiRequestOptions): Promise<T> {
    return this.request<T>(path, { ...options, method: 'GET' });
  }

  post<T>(path: string, body?: unknown, options?: ApiRequestOptions): Promise<T> {
    return this.request<T>(path, { ...options, method: 'POST', body });
  }

  put<T>(path: string, body?: unknown, options?: ApiRequestOptions): Promise<T> {
    return this.request<T>(path, { ...options, method: 'PUT', body });
  }

  patch<T>(path: string, body?: unknown, options?: ApiRequestOptions): Promise<T> {
    return this.request<T>(path, { ...options, method: 'PATCH', body });
  }

  delete<T>(path: string, options?: ApiRequestOptions): Promise<T> {
    return this.request<T>(path, { ...options, method: 'DELETE' });
  }
}

export const apiClient = new ApiClient();
