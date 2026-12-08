# Firebase setup (sign-in + optional cloud backup)

Veilchat uses Firebase **only** for accounts (email/password and Google sign-in) and, optionally, an
encrypted cloud backup. Messages never go through Firebase. You need your own Firebase project to build
the app; none of the original project's config is in this repository.

## 1. Create the project
1. https://console.firebase.google.com → **Add project** (the free Spark plan is enough).
2. **Authentication → Sign-in method** → enable **Email/Password**.
   *(Optional)* enable **Google**.
3. **Authentication → Settings → Authorized domains** → add every domain you serve the web build from
   (e.g. `localhost`, `<you>.github.io`). It's needed for the Google popup on web.

## 2. Web config → `.env`
**Project settings → General → Your apps → Add app → Web**. Copy the values into `.env`:

```bash
cp .env.example .env
# then edit:
EXPO_PUBLIC_FIREBASE_API_KEY=...        # (Firebase API Key)
EXPO_PUBLIC_FIREBASE_PROJECT_ID=...     # (Firebase Project ID)
EXPO_PUBLIC_FIREBASE_APP_ID=...         # (Firebase App ID)
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=...    # <project-id>.firebaseapp.com
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=...    # (Google OAuth Web Client ID), optional
```

These are client identifiers that ship inside every build of the app. Your security comes from the Auth
settings and the Firestore rules below, not from hiding these values. Keep them out of git anyway: `.env`
is git-ignored.

## 3. Android config → `google-services.json`
**Project settings → Your apps → Add app → Android**. Use package `com.veilchat.app`, or your own package
(then change `android.package` in `app.json`). Download `google-services.json` into the project root.
It is git-ignored; `google-services.example.json` shows the expected shape.

For **Google sign-in on Android**, add your signing key's SHA-1 and SHA-256 to that Android app:

```bash
keytool -list -v -keystore credentials/your-release.jks -alias YOUR_KEY_ALIAS
```

Then download `google-services.json` again. It must contain an `oauth_client` entry with `"client_type": 1`.

## 4. (Optional) Firestore cloud backup
Without this, the app backs up only to the Nostr relays and shows "Not available yet" on the Firebase card.

1. **Firestore Database → Create database** → Production mode.
2. **Rules** → publish:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /backups/{uid}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

> ⚠️ The Firestore backup is encrypted with a random key stored **next to the data**. That protects it
> from other users, but **not** from whoever controls the Firebase project. See [SECURITY.md](../SECURITY.md).
