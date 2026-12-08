# Changelog

## 1.5.2
- **Fixed: the same person showing up many times in email search.** Every fresh install that didn't restore a
  backup created a new identity, and each one left its own listing for the same email. Search now shows only
  the account's current identity (the one with the newest sign-in proof). Verified still beats unverified; if
  two keys carry the very same proof (a copied proof), both are shown.

## 1.5.1
- **Security fix: the email directory no longer publishes a live sign-in token.** The app holds the Firebase ID
  token on the device and publishes it only after it has expired, so a listing can't be used to access the
  account or its Firestore backup. New accounts become findable by email about an hour after their first
  sign-in; the search screens say so, and invite links work immediately.
- Privacy policy updated to match.
- Tests for the new proof rules; lint is now warning-free (including tests).

## 1.5.0
- **Renamed to Veilchat.** The second interface is now **Veilgram** ("Switch to Veilgram" / "Switch to Veilchat").
- New Android package ID `com.veilchat.app`. It installs as a separate app from We-chat (`com.echat.p2p`);
  sign in again and restore from backup. The signing key is unchanged.
- New launcher icon (the chat-bubble mark) replacing the Expo template icon; removed unused template images
  and the old "E-Chat" wordmark images.
- Invite links are now `veilchat://add/…`; old `echat://add/…` links still open the app.
- Protocol labels (`echat/v1/…`) are unchanged, so identities, backups and directory listings stay compatible.

## 1.4.3
- Online / offline status in both interfaces: heartbeat presence over ephemeral relay events, "online" / "last seen …" text, green avatar dot, privacy switch ("Show Online Status" / "Last Seen & Online").
- UI fixes: empty states, dark-mode soft buttons, toggle rows without chevrons, duplicate Cancel in We-gram New Message, PIN shake on wrong PIN, calmer entrances.
- Privacy policy and terms corrected to describe relays, backups and the directory listing accurately.

## 1.4.2
- Fixed the "Switch to We-gram" transition, broad UI polish, about 100 calm animations.

## 1.4.1
- Profile photo fixes, We-gram animations.

## 1.4.0
- We-gram: a Telegram-inspired second interface over the same account and chats, with a switch in Settings.

## 1.3.x
- Clean three-step splash (logo → credit → welcome).

## 1.2.x
- Messenger UI redesign, groups, app lock, chat backup and restore (Firestore + relays), crash fixes.

## 1.0 – 1.1
- Encrypted messaging over Nostr relays, email/Google sign-in, email directory, invite links.
