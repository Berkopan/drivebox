export const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:8080';

export class ApiError extends Error {
  status: number;
  details: string;

  constructor(message: string, status: number, details: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

type RequestOptions = Omit<RequestInit, 'credentials'>;

function getErrorMessageFromBody(bodyText: string): string | null {
  if (!bodyText) {
    return null;
  }

  try {
    const parsed = JSON.parse(bodyText) as unknown;
    if (parsed && typeof parsed === 'object') {
      const maybeMessage = (parsed as Record<string, unknown>).message;
      if (typeof maybeMessage === 'string' && maybeMessage.trim()) {
        return maybeMessage;
      }

      const maybeError = (parsed as Record<string, unknown>).error;
      if (typeof maybeError === 'string' && maybeError.trim()) {
        return maybeError;
      }
    }
  } catch {
    return bodyText.trim() || null;
  }

  return bodyText.trim() || null;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: 'include',
  });

  if (!response.ok) {
    const bodyText = await response.text().catch(() => '');
    const message =
      getErrorMessageFromBody(bodyText) ||
      response.statusText ||
      `Request failed with status ${response.status}`;

    throw new ApiError(message, response.status, bodyText);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get('content-type');
  if (contentType?.includes('application/json')) {
    return (await response.json()) as T;
  }

  return undefined as T;
}

export function apiGet<T>(path: string) {
  return request<T>(path, { method: 'GET' });
}

export function apiPost<TResponse, TBody = unknown>(path: string, body?: TBody) {
  return request<TResponse>(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export function apiPatch<TResponse, TBody = unknown>(path: string, body: TBody) {
  return request<TResponse>(path, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
}

export function apiDelete<TResponse = void>(path: string) {
  return request<TResponse>(path, { method: 'DELETE' });
}
