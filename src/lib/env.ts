// Every environment value the app reads, checked once at startup. A missing or malformed
// value fails here with its name instead of as `undefined` inside a request later.
import { z } from 'zod';

const schema = z.object({
  EXPO_PUBLIC_API_URL: z.url(),
  EXPO_PUBLIC_APP_ENV: z.enum(['development', 'preview', 'production']).default('development'),
});

// Written out one by one on purpose: Expo inlines `process.env.EXPO_PUBLIC_X` only where
// it is read by its full literal name. `process.env[name]` and destructuring stay undefined.
const env = schema.parse({
  EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL,
  EXPO_PUBLIC_APP_ENV: process.env.EXPO_PUBLIC_APP_ENV,
});

export { env };
