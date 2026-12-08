# Veilchat: an experimental serverless P2P messenger

> Formerly **We-chat** (up to v1.4.3). Renamed in v1.5.0 to avoid confusion with Tencent's WeChat.

> **⚠️ Status: experimental, not audited.**
> This is a technical demonstration and learning project. It has had **no independent security review**,
> it has **no forward secrecy**, and message delivery depends on free public relays that guarantee nothing.
> **Do not use it for anything sensitive.** It is not a WhatsApp, Signal, or Telegram replacement.

Veilchat is a React Native (Expo) messenger with **no app server**. Each user's identity is a key pair
generated on the device. Messages are encrypted on the phone and carried as opaque envelopes over public
[Nostr](https://nostr.com) relays, which also act as the offline queue. Firebase handles only sign-in and an
optional backup. It never sees messages.

The app has two interfaces over the same account and data: the default **Veilchat** look and **Veilgram**, a
Telegram-inspired look you can switch to in Settings and switch back from.

<p>
  <img src="docs/screenshots/wechat-chats-online.jpg" width="200" alt="Chat list with online indicator">
  <img src="docs/screenshots/wechat-chat-online.jpg" width="200" alt="Conversation with online status">
  <img src="docs/screenshots/wechat-contact-info.jpg" width="200" alt="Contact info">
  <img src="docs/screenshots/wegram-chat.jpg" width="200" alt="Veilgram conversation">
</p>

---

## What works

| Area | Details |
|---|---|
| Accounts | Email/password and Google sign-in (Firebase Auth). Email verification is optional. |
| 1:1 chat | Text messages, replies/quotes, delete, sent → delivered → read receipts, typing indicator |
| Online status | "online" / "last seen …", a green dot on avatars, and a privacy switch to hide it (which also hides others' status from you) |
| Groups | Up to 50 members. The admin can rename and add/remove members, and members can leave. Each message is sent to every member separately. |
| Finding friends | By exact email address (a signed directory entry on relays), or an invite link / peer ID |
| Offline delivery | Relays store encrypted envelopes for up to 30 days, plus a local outbox with retry |
| Backup / restore | Friends, groups, identity and history come back after reinstalling and logging in (see [docs/BACKUP.md](docs/BACKUP.md)) |
| App lock | PIN and biometrics, plus per-chat lock |
| UI | Light and dark themes, two full interfaces (Veilchat / Veilgram), calm animations |

## Known limitations (read before trying it)

- **No forward secrecy.** Messages use static keys (see [SECURITY.md](SECURITY.md)). If a device's secret key
  leaks, anyone who recorded the encrypted envelopes from the relays can decrypt all past and future messages.
- **Not audited.** The cryptography uses well-known, audited primitives (`@noble/*`), but the way they are
  combined here has not been reviewed by anyone else.
- **Delivery is best effort.** It depends on four free public relays (`src/p2p/relays.ts`). They can rate-limit,
  drop events, or disappear. Nothing pushes messages to you while the app is closed. They arrive when you open it.
- **Not yet validated on real phones across different networks.** Automated tests run two or three simulated
  users against the real relays (web build), and the Android APK passes launch and native-module checks.
  Long-term, real-world cross-network testing is still to do.
- **No media.** No photos, files or voice notes in chats (the profile photo is the only image).
  **No voice or video calls** (the buttons show "coming soon"). **No multi-device.** **No update channel.**
- **iOS is untested.**
- The Firebase cloud backup is protected by Firestore rules, **not end-to-end encrypted**. The relay backup is.
  Details in [SECURITY.md](SECURITY.md).

## How it works

```
 ┌────────────┐  sealed envelope (XChaCha20-Poly1305)  ┌──────────────────────┐            ┌────────────┐
 │  Alice's   │ ─────────────────────────────────────► │ public Nostr relays  │ ─────────► │   Bob's    │
 │   phone    │   Nostr event, throwaway signing key,  │ (store ≤ 30 days,    │  subscribe │   phone    │
 │ Ed25519 id │   tag p = sha256("inbox" ‖ Bob's key)  │  can't read content) │  to inbox  │ Ed25519 id │
 └────────────┘                                        └──────────────────────┘            └────────────┘
        │  sign-in only (email / Google)                                                         │
        └─────────────────────────────►  Firebase Auth  ◄────────────────────────────────────────┘
```

- **Identity:** an Ed25519 key pair made on the device. The peer ID is the public key. The secret key is kept in
  SecureStore on native and in `localStorage` on the web build.
- **Envelope:** an outer sealed box (ephemeral X25519 → HKDF-SHA256 → XChaCha20-Poly1305) hides the sender
  from relays. An inner static-DH box authenticates the sender.
- **Transport:** each envelope is a Nostr event signed by a fresh throwaway key and addressed to a hashed
  inbox tag. Stored events (kind 1059, 30-day expiry) carry messages and receipts. Ephemeral events
  (kind 21059) carry typing and presence.

Full protocol: [docs/PROTOCOL.md](docs/PROTOCOL.md). Backup design: [docs/BACKUP.md](docs/BACKUP.md).
Threat model: [SECURITY.md](SECURITY.md).

> "Peer-to-peer" here means **no server of our own**. Phones do not connect to each other directly. There is
> no WebRTC and no TURN; every message passes through third-party relays.

## Tech stack

Expo SDK 58 · React Native 0.88 · TypeScript · expo-router · zustand · Reanimated 4 · FlashList v2 ·
nostr-tools · @noble/ciphers, curves, hashes · fflate · Firebase Auth (JS SDK on web, React Native Firebase on Android)

## Getting started

**Prerequisites:** Node 22+, npm. For Android builds, also JDK 17–21 and the Android SDK.
**You need your own Firebase project.** This repo contains no real keys.

```bash
git clone https://github.com/zunawetsidsdiky-boop/Veilchat.git
cd Veilchat
npm ci

cp .env.example .env                                   # (Firebase Config): fill in your own values
cp google-services.example.json google-services.json   # replace with the real file from Firebase (Android only)
```

Step-by-step Firebase setup: [docs/SETUP-FIREBASE.md](docs/SETUP-FIREBASE.md).

### Run

```bash
npm run web            # web build in the browser (fastest way to try it: open two browser profiles)
npx expo run:android   # debug build on an emulator or device (generates /android via prebuild)
```

### Release APK

Build locally with Gradle after `npx expo prebuild`, or with EAS:

```bash
cp credentials.example.json credentials.json   # (Release Signing Config): point it at YOUR keystore
eas build -p android --profile production --local
```

For EAS builds, provide the `EXPO_PUBLIC_*` variables with `eas env:create` (or your CI's secret store).
`.env` is git-ignored and is not uploaded. Never commit a keystore or its passwords.

## Project structure

```
src/
  app/            expo-router screens (Veilchat) + app/wegram, app/wg (Veilgram interface)
  p2p/            crypto envelope, protocol validation, relay transport, messaging engine, directory, invites
  backup/         snapshot, encryption codec, Firestore and relay backup, restore
  auth/           Firebase account adapters (web / native), app lock (PIN, biometrics)
  store/          zustand stores (chats, identity, settings), persisted to AsyncStorage
  components/     Veilchat UI components
  wegram/         Veilgram (Telegram-style) components, theme, chat list
  motion/         shared animation kit (Reanimated shared values, no layout animations)
  theme/          design tokens, metrics, typography
tests/            unit tests (crypto, protocol, groups, JWT, directory) + live-relay backup test
docs/             protocol, backup, Firebase setup
site/             tiny static pages for web invite links
```

## Scripts

| Command | What it does |
|---|---|
| `npm run web` / `npm start` | Expo dev server |
| `npm run typecheck` | `tsc --noEmit` (run `npx expo start` once first, or create `expo-env.d.ts`) |
| `npm run lint` | ESLint (expo config) |
| `npm test` | Offline unit tests |
| `npm run test:network` | Also the live-relay backup round-trip (uses public relays) |
| `npm run export:web` | Static web build in `dist/` |

## Contributing and security

Issues and PRs are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).
**Please report security problems privately.** See [SECURITY.md](SECURITY.md).

## Credits and disclaimers

- UI built from community Figma designs. The Veilgram interface follows the *Telegram UI Screens (Community)*
  Figma file.
- Fonts: Roboto and Poppins (Google Fonts, SIL Open Font License).
- Cryptography: [`@noble`](https://paulmillr.com/noble/) libraries by Paul Miller. Relays: the public Nostr network.
- **Not affiliated with, endorsed by, or connected to Tencent (WeChat) or Telegram.** "Veilgram" is a visual
  homage, not an official client, and does not use Telegram's servers or protocol.

## License

[MIT](LICENSE) © 2026 Zunawet
