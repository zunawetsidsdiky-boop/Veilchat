/**
 * Firebase client config (Firebase Config) — read from EXPO_PUBLIC_* env vars at build time.
 * Copy `.env.example` to `.env` and fill in your own project's values. Nothing is hard-coded here.
 */
export const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
};

/** OAuth "Web client (auto created by Google Service)" — native Google Sign-In asks Google for an ID token for this audience. */
export const googleWebClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '';

export function firebaseConfigured(): boolean {
  return firebaseConfig.apiKey !== '' && firebaseConfig.projectId !== '';
}
