/**
 * Public, non-secret configuration. EXPO_PUBLIC_* values are bundled into the app,
 * so nothing secret may live here. Secrets (M-Pesa, Daraja, Expo push access token) stay on Laravel.
 */
const rawApiUrl = process.env.EXPO_PUBLIC_API_URL ?? '';
const appEnv = process.env.EXPO_PUBLIC_APP_ENV ?? 'development';

function resolveApiUrl(): string {
  if (!rawApiUrl) {
    if (__DEV__) {
      return 'http://localhost:8000/api/v1';
    }
    throw new Error('EXPO_PUBLIC_API_URL is not configured for this build.');
  }

  if (appEnv === 'production' && !rawApiUrl.startsWith('https://')) {
    throw new Error('Production builds must use an HTTPS API URL.');
  }

  return rawApiUrl.replace(/\/+$/, '');
}

export const API_URL = resolveApiUrl();
export const APP_ENV = appEnv;

/** Reverb connection. The app key is public (it is sent to every browser too); the secret never leaves Laravel. */
export const REVERB = {
  key: process.env.EXPO_PUBLIC_REVERB_KEY ?? '',
  host: process.env.EXPO_PUBLIC_REVERB_HOST ?? 'localhost',
  port: Number(process.env.EXPO_PUBLIC_REVERB_PORT ?? 8080),
  scheme: (process.env.EXPO_PUBLIC_REVERB_SCHEME ?? 'http') as 'http' | 'https',
};
