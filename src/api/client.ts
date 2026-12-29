// The one function every request goes through: fetch, check the status, parse with zod.
// Parsing here, at the edge, means the rest of the app only ever sees data of the right
// shape. Throwing is what makes TanStack Query retry and set `isError`.
import type { z } from 'zod';

import { env } from '@/lib/env';
import { getAuthToken } from '@/lib/secure-store';

const TIMEOUT_MS = 15_000;

class HttpError extends Error {
  status: number;

  constructor(status: number, message?: string) {
    super(message ?? `Request failed with ${status}`);
    this.name = 'HttpError';
    this.status = status;
  }
}

class TimeoutError extends Error {
  constructor() {
    super('Request timed out');
    this.name = 'TimeoutError';
  }
}

const isNotFound = (error: unknown) => error instanceof HttpError && error.status === 404;

type RequestOptions<T extends z.ZodType> = {
  schema: T;
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  // Pass the `signal` from the queryFn context: Query then cancels superseded requests.
  signal?: AbortSignal;
  // A server that already applied this key answers with the first result instead of
  // applying the write again.
  idempotencyKey?: string;
};

const request = async <T extends z.ZodType>(
  path: string,
  { schema, method = 'GET', body, signal, idempotencyKey }: RequestOptions<T>,
): Promise<z.infer<T>> => {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, TIMEOUT_MS);
  const onAbort = () => controller.abort();
  if (signal?.aborted) {
    controller.abort();
  }
  signal?.addEventListener('abort', onAbort, { once: true });

  try {
    const token = getAuthToken();
    const response = await fetch(`${env.EXPO_PUBLIC_API_URL}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) {
      throw new HttpError(response.status);
    }
    // 204 has no body to read: pass `z.void()` as the schema for such an endpoint.
    return schema.parse(response.status === 204 ? undefined : await response.json());
  } catch (error) {
    if (timedOut) {
      throw new TimeoutError();
    }
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
};

export { HttpError, isNotFound, request, TimeoutError };
