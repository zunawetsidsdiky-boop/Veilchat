/* global __dirname */
/**
 * Minimal test runner: runs the compiled tests in .test-out/ one by one.
 *   npm test               → offline unit tests (crypto, protocol/groups, JWT, directory)
 *   npm run test:network   → also the live-relay backup round-trip (talks to public Nostr relays)
 * `@/…` imports resolve to src/, and native-only Expo modules get tiny Node stubs.
 */
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const OUT = path.join(__dirname, '..', '.test-out');
const OFFLINE = ['crypto', 'groups', 'jwt', 'directory'];
const NETWORK = ['backup'];
const names = process.argv.includes('--network') ? [...OFFLINE, ...NETWORK] : OFFLINE;

const prelude = `
const M = require('module');
const resolve = M._resolveFilename;
M._resolveFilename = function (req, ...a) {
  if (req.startsWith('@/')) req = ${JSON.stringify(path.join(OUT, 'src'))} + '/' + req.slice(2);
  return resolve.call(this, req, ...a);
};
const load = M._load;
const STUBS = {
  'expo-localization': { getLocales: () => [{ languageTag: 'en-US', languageCode: 'en', regionCode: 'US' }], getCalendars: () => [{ uses24hourClock: false, timeZone: 'UTC' }] },
};
M._load = function (req, ...a) { return STUBS[req] ?? load.call(this, req, ...a); };
`;

let failed = 0;
for (const n of names) {
  const file = path.join(OUT, 'tests', `${n}.test.js`);
  console.log(`\n=== ${n}`);
  try {
    execFileSync(process.execPath, ['-e', `${prelude}\nrequire(${JSON.stringify(file)});`], { stdio: 'inherit' });
  } catch {
    failed++;
  }
}
console.log(failed ? `\n${failed} test file(s) failed` : '\nall test files passed');
process.exit(failed ? 1 : 0);
