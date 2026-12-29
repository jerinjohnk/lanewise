// Turns an error into what the user is told. Screens render the result; none of them
// inspect an error. Copy lives in the locale files under `problem.<kind>`.
import { ZodError } from 'zod';

import { HttpError, isNotFound, TimeoutError } from '@/api/client';

type ProblemKind =
  'offline' | 'notFound' | 'badResponse' | 'timeout' | 'busy' | 'server' | 'unknown';
type Problem = { kind: ProblemKind; canRetry: boolean };

// Retry is pointless offline (the query resumes by itself) and after a 404.
const OFFLINE: Problem = { kind: 'offline', canRetry: false };
const NOT_FOUND: Problem = { kind: 'notFound', canRetry: false };

// `isOnline` is passed in, read by the caller through `useIsOnline`, so the copy changes
// when the connection does.
const describeError = (error: unknown, isOnline: boolean): Problem => {
  if (!isOnline) {
    return OFFLINE;
  }
  if (isNotFound(error)) {
    return NOT_FOUND;
  }
  if (error instanceof ZodError) {
    return { kind: 'badResponse', canRetry: true };
  }
  if (error instanceof TimeoutError) {
    return { kind: 'timeout', canRetry: true };
  }
  // The API passes on Riot's rate limit as 429: a short wait fixes it.
  if (error instanceof HttpError && error.status === 429) {
    return { kind: 'busy', canRetry: true };
  }
  if (error instanceof HttpError && error.status >= 500) {
    return { kind: 'server', canRetry: true };
  }
  return { kind: 'unknown', canRetry: true };
};

export { describeError, NOT_FOUND, OFFLINE };
export type { Problem, ProblemKind };
