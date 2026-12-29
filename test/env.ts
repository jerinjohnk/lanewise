// Runs before any module is loaded, so `@/lib/env` parses in tests.
process.env.EXPO_PUBLIC_API_URL = 'https://api.test';
process.env.EXPO_PUBLIC_APP_ENV = 'development';
