# Security

> **Veilchat is experimental and has not been audited.** This page describes exactly what the code does and
> does not protect, so you can judge it yourself. Please don't rely on it for anything sensitive.

## Reporting a vulnerability

Please **don't open a public issue** for security problems. Use GitHub's
**Security → Report a vulnerability** (private advisory) on this repository instead. Include steps to
reproduce. I'll acknowledge as soon as I can. This is a hobby project, so there's no bug bounty and no SLA.

## Cryptography, precisely

| Part | Construction (`src/p2p/crypto.ts`) |
|---|---|
| Identity | Ed25519 key pair from the platform CSPRNG. X25519 keys are derived from it (birational map). |
| Outer layer (sender hiding) | Ephemeral X25519 with the recipient → HKDF-SHA256 (`echat/v1/seal`) → XChaCha20-Poly1305, random 24-byte nonce |
| Inner layer (sender authentication) | Static X25519(sender, recipient) → HKDF-SHA256 (`echat/v1/box`) → XChaCha20-Poly1305 |
| Primitives | `@noble/curves`, `@noble/ciphers`, `@noble/hashes` (independently audited libraries) |
| Payload validation | Every decrypted payload is strictly schema-checked (`src/p2p/protocol.ts`) |

This is an **authenticated sealed-box** design (similar in spirit to libsodium's `crypto_box_seal` plus
`crypto_box`). It is **not** the Signal protocol.

### What it protects
- **Message content** from relays and anyone in the network path. Relays store and forward opaque bytes.
- **Who sent a message** from relays: the outer layer uses a fresh ephemeral key, and every Nostr event is
  signed by a fresh throwaway key.
- **Forgery between users:** only the real sender and recipient can compute the inner key, so a third user
  can't impersonate a contact.

### What it does NOT protect
- **No forward secrecy and no post-compromise security.** Keys are static. If a device's secret key is
  stolen, every envelope addressed to that user that someone has recorded (relays keep them up to 30 days, and
  anyone can archive them) can be decrypted. No Double Ratchet yet.
- **Metadata.** Relays see the recipient's inbox tag (`sha256("echat/v1/inbox" ‖ public key)`), which stays the
  same for every message to that person. They also see timestamps, sizes, your IP address, and when you're
  online (presence pings while the app is open). Use a VPN or Tor if that matters.
- **Replay and ordering** are handled by app-level dedupe and timestamps, not by the cryptography.
- **Endpoint security.** On Android the secret key is kept in SecureStore (Android Keystore-backed). On the
  **web build it's in `localStorage`**, readable by any script running on that origin.
- **No key verification UI** (no safety numbers yet). You trust that the peer ID you got by email lookup or
  invite link really belongs to your friend.

## Known issues

1. **Email directory publishes a Firebase ID token.** To prove ownership of an email address, the directory
   listing (`src/p2p/directory.ts`) includes the user's Firebase ID token in plain JSON on public relays.
   That token **contains the email address and Firebase UID in readable form**. It is also a **bearer
   credential, valid for up to one hour** after publishing. The hashed `d` tag therefore doesn't hide the email
   from anyone who fetches the listing. And while the token is valid, someone who grabs it could call Firebase
   APIs as that user, for example to read that user's Firestore backup (see 2).
   *Planned fix:* replace the raw token with a proof that isn't a credential, or drop email discovery in favour of
   invite links.
2. **Firestore backup isn't end-to-end encrypted.** The cloud copy is encrypted with a random key stored in the
   same Firestore document, protected only by security rules (`request.auth.uid == uid`). Whoever operates
   the Firebase project, or anyone holding a valid ID token for the user (see 1), can decrypt it. It
   includes the identity secret key. The **relay backup** is end-to-end: its key is
   `scrypt(password, "echat/v1/backup|" + uid, N=2^14, r=8, p=1)`.
   *Mitigation today:* leave Firestore disabled. The app then uses only the relay backup.
3. **Contact discovery by known email.** Anyone who knows (or guesses) an email address can check whether it
   has a listing and get its peer ID and display name. That's inherent to exact-match discovery without a
   server.
4. **Relays are untrusted third parties.** They can drop, delay or refuse events (rate limits are common). The
   app retries and marks messages as failed, but delivery is not guaranteed.

## Secrets in this repository

None. Firebase config, the Google OAuth client ID, `google-services.json`, the release keystore and its
passwords are all excluded (`.gitignore`). They're replaced with `.env.example`,
`google-services.example.json` and `credentials.example.json` placeholders. If you fork this, use your
own Firebase project and signing key.
