/** Email-directory proof rules (src/p2p/directory.ts proofStatus / proofValid / emailTag) + invite parsing. */
process.env.EXPO_PUBLIC_FIREBASE_API_KEY = 'test-key';
process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID = 'test-project';

async function main() {
  const { proofValid, proofStatus, emailTag, publishableIn, EXPIRED_PROOF_WINDOW_S, pickCurrent } = await import('../src/p2p/directory');
  const { parseInvite, inviteLink } = await import('../src/p2p/invite');
  let fail = 0;
  const t = (n: string, c: boolean) => {
    if (!c) fail++;
    console.log(c ? 'PASS' : 'FAIL', n);
  };
  const iat = 1_800_000_000;
  const base = { iss: 'https://securetoken.google.com/test-project', aud: 'test-project', email: 'John.Lennon@Example.com', email_verified: true, iat };
  t('verified email accepted (case-insensitive)', proofValid(base, 'john.lennon@example.com', iat + 10));
  t('unverified email rejected', !proofValid({ ...base, email_verified: false }, 'john.lennon@example.com', iat + 10));
  t('missing email_verified rejected', !proofValid({ ...base, email_verified: undefined }, 'john.lennon@example.com', iat + 10));
  t('different email rejected', !proofValid(base, 'paul@example.com', iat + 10));
  t('other project rejected', !proofValid({ ...base, aud: 'evil-proj', iss: 'https://securetoken.google.com/evil-proj' }, 'john.lennon@example.com', iat + 10));
  t('stale proof rejected (published > 1 h after iat)', !proofValid(base, 'john.lennon@example.com', iat + 3601 + 60));
  t('phone-only token rejected', !proofValid({ iss: base.iss, aud: base.aud, phone_number: '+8801712345678', iat }, 'john.lennon@example.com', iat));
  t('null claims rejected', !proofValid(null, 'john.lennon@example.com', iat));
  t('unverified listing accepted but marked unverified', proofStatus({ ...base, email_verified: false }, 'john.lennon@example.com', iat + 10)?.verified === false);
  t('verified listing marked verified', proofStatus(base, 'john.lennon@example.com', iat + 10)?.verified === true);
  t('unverified for another address still rejected', proofStatus({ ...base, email_verified: false }, 'paul@example.com', iat + 10) === null);
  t('unverified stale proof still rejected', proofStatus({ ...base, email_verified: false }, 'john.lennon@example.com', iat + 3700) === null);
  // 1.5.0: proofs are published only after the token expired
  const exp = iat + 3600;
  const withExp = { ...base, exp };
  t('expired-token listing accepted', proofValid(withExp, 'john.lennon@example.com', exp + 120));
  t('expired-token listing accepted at the window edge', proofValid(withExp, 'john.lennon@example.com', exp + EXPIRED_PROOF_WINDOW_S));
  t('expired-token listing rejected past the window', !proofValid(withExp, 'john.lennon@example.com', exp + EXPIRED_PROOF_WINDOW_S + 1));
  t('expired-token listing for another address rejected', !proofValid(withExp, 'paul@example.com', exp + 120));
  t('gap between legacy and expired windows is not special', proofValid(withExp, 'john.lennon@example.com', exp));
  const jwt = (claims: object) => `e30.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.sig`;
  const now = 1_900_000_000;
  t('live token is not publishable yet', (publishableIn(jwt({ iat: now - 60, exp: now + 3540 }), now) ?? 0) > 3500);
  t('just-expired token waits for the skew margin', publishableIn(jwt({ iat: now - 3600, exp: now }), now) === 60);
  t('expired token is publishable', publishableIn(jwt({ iat: now - 4000, exp: now - 400 }), now) === 0);
  t('too-old token is never publishable', publishableIn(jwt({ iat: now - 30 * 86400, exp: now - 30 * 86400 + 3600 }), now) === null);
  t('garbage token is never publishable', publishableIn('not-a-jwt', now) === null);
  // one person, many old identities (reinstalls without a restore) → only the current one is shown
  const h = (peer: string, iat: number, verified = true) => ({ peerId: peer.repeat(64), name: 'Z', email: 'z@x.com', verified, iat });
  const six = [h('1', 100), h('2', 200), h('3', 600), h('4', 300), h('5', 500), h('6', 400)];
  const cur = pickCurrent(six);
  t('six identities collapse to one', cur.length === 1);
  t('the identity with the newest proof wins', cur[0]?.peerId === '3'.repeat(64));
  t('result has no iat field', cur[0] !== undefined && !('iat' in cur[0]));
  t('verified beats a newer unverified', pickCurrent([h('a', 100, true), h('b', 900, false)])[0]?.peerId === 'a'.repeat(64));
  t('unverified only: newest wins', pickCurrent([h('a', 100, false), h('b', 900, false)]).map((x) => x.peerId).join() === 'b'.repeat(64));
  t('copied proof (same newest token) shows both', pickCurrent([h('a', 700), h('b', 700), h('c', 100)]).length === 2);
  t('empty stays empty', pickCurrent([]).length === 0);
  const { keysFromSecretHex } = await import('../src/p2p/crypto');
  const pk = Buffer.from(keysFromSecretHex('11'.repeat(32)).edPublic).toString('hex');
  t('invite: legacy echat:// link', parseInvite(`echat://add/${pk}?n=Ann%20B`)?.name === 'Ann B');
  t('invite: veilchat:// link', parseInvite(`veilchat://add/${pk}?n=Ann%20B`)?.name === 'Ann B');
  t('invite: makes veilchat:// links', inviteLink(pk, 'Ann').startsWith('veilchat://add/'));
  t('invite: web https link', parseInvite(`Chat with me https://8081-x.e2b.app/add/${pk}?n=Ann`)?.peerId === pk);
  t('invite: bare id', parseInvite(pk.toUpperCase())?.peerId === pk);
  t('invite: garbage rejected', parseInvite('https://x.com/add/123') === null);
  t('tag normalises case/space', emailTag(' John.Lennon@Example.com ') === emailTag('john.lennon@example.com'));
  t('tag differs per address', emailTag('a@b.co') !== emailTag('a@b.com'));
  t('tag hides the address', !emailTag('john.lennon@example.com').includes('john'));
  if (fail) process.exit(1);
}
void main();
