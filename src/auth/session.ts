/**
 * Glue between the Firebase account and the device's P2P identity.
 *
 * The Ed25519/X25519 identity is generated on this device and never leaves it; the Firebase
 * account only vouches for the email in the public directory (docs/PROTOCOL.md §Directory).
 */
import { router } from 'expo-router';

import { getAccount, type AuthUser } from '@/auth/account';
import { lockEnabled } from '@/auth/lock';
import { adoptLoginPassword, backupNow, useBackup } from '@/backup/manager';
import { resetReveals } from '@/hooks/useHydrated';
import { publishListing } from '@/p2p/directory';
import { takePendingInvite } from '@/p2p/invite';
import { useChats } from '@/store/chats';
import { loadSecret, useIdentity } from '@/store/identity';
import { useSettings } from '@/store/settings';
import { normalizeEmail } from '@/utils/email';
import { chatsHome } from '@/wegram/mode';
import { SAVED_ID, useWegram } from '@/wegram/store';

/** Name to suggest when the account has none: "john.lennon@x.com" → "John Lennon". */
export function nameFromEmail(email: string): string {
  const local = email.split('@')[0] ?? '';
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
    .slice(0, 64);
}

/** Password accounts must confirm their address before they can be listed. */
export function needsVerification(user: AuthUser): boolean {
  return user.provider === 'password' && !user.emailVerified;
}

/**
 * After Firebase sign-in. Same account as this device's identity → straight in.
 * Otherwise (fresh install / reinstall / another account) → the Restore screen looks for a
 * backup of this account first and restores friends, groups and messages, or starts fresh.
 */
export async function completeSignIn(user: AuthUser, name: string): Promise<void> {
  const email = normalizeEmail(user.email);
  useSettings.getState().setLastEmail(email);
  const displayName = name.trim() || user.displayName || nameFromEmail(email);
  const { identity, update } = useIdentity.getState();
  if (identity && identity.email === email) {
    update({ displayName, emailVerified: user.emailVerified });
    void adoptLoginPassword(user).catch(() => undefined);
    await finishSignIn();
    return;
  }
  pendingSignIn = { user, displayName };
  router.replace('/restore');
}

let pendingSignIn: { user: AuthUser; displayName: string } | null = null;
/** the sign-in the Restore screen is completing (null after an app restart → back to login) */
export function getPendingSignIn() {
  return pendingSignIn;
}

/** Restore screen, no backup used: a brand-new identity for this account. */
export async function startFresh(): Promise<void> {
  const p = pendingSignIn;
  if (!p) return;
  const { identity, create } = useIdentity.getState();
  // a different account on this device: its chats belonged to the previous identity
  if (identity) {
    useChats.getState().reset();
    useBackup.getState().reset();
    useWegram.setState({ saved: [], pinned: [SAVED_ID], archived: [], markedUnread: [] });
  }
  await create(p.displayName, normalizeEmail(p.user.email), p.user.emailVerified);
}

/** Restore screen, backup applied: keep the restored identity, refresh what the account says. */
export function afterRestore(): void {
  const p = pendingSignIn;
  if (!p) return;
  useIdentity.getState().update({ emailVerified: p.user.emailVerified });
}

/** Last step of every sign-in: mark signed in, list the email, open the chats (or a pending invite). */
export async function finishSignIn(): Promise<void> {
  pendingSignIn = null;
  useSettings.getState().setSignedIn(true);
  void publishMyListing();
  const invite = takePendingInvite();
  if (invite) router.replace({ pathname: '/add/[peer]', params: invite.name ? { peer: invite.peerId, n: invite.name } : { peer: invite.peerId } });
  else router.replace(chatsHome());
}

/**
 * (Re-)publish this device's directory listing (marked verified once the emailed link was opened).
 * Runs after sign-in, on every app start and periodically (picks up a verification link opened later).
 */
export async function publishMyListing(): Promise<boolean> {
  const account = getAccount();
  const me = useIdentity.getState().identity;
  if (!account || !me?.email) return false;
  try {
    const user = await account.reload();
    if (!user || normalizeEmail(user.email) !== me.email) return false;
    const [token, secret] = await Promise.all([account.idToken(), loadSecret()]);
    if (!token || !secret) return false;
    if (user.emailVerified && !me.emailVerified) useIdentity.getState().update({ emailVerified: true });
    return await publishListing(secret, me.publicKey, me.displayName, me.email, token);
  } catch {
    return false;
  }
}

const LOGOUT_BACKUP_MS = 4000;

/** Profile → Logout: signs out of Firebase; the P2P identity and chats stay encrypted on the device. */
export async function logout(): Promise<void> {
  // last backup while still signed in (bounded — never hold the user on the logout tap for long)
  await Promise.race([backupNow(), new Promise((r) => setTimeout(r, LOGOUT_BACKUP_MS))]);
  useSettings.getState().setSignedIn(false);
  resetReveals();
  await getAccount()?.signOut().catch(() => undefined);
  router.replace('/login');
}

/** Where to go after the splash / unlock. */
export function homeRoute(): '/intro' | '/login' | '/chats' | '/wegram/chats' | '/pin' {
  const { onboarded, signedIn } = useSettings.getState();
  if (!onboarded) return '/intro';
  if (!useIdentity.getState().identity || !signedIn) return '/login';
  return lockEnabled() ? '/pin' : chatsHome();
}
