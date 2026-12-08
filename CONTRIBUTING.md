# Contributing

Thanks for taking a look! This is an experimental, single-maintainer project, so small, focused PRs are easiest to review.

## Setup
1. `npm ci`
2. `cp .env.example .env` and fill in **your own** Firebase project ([docs/SETUP-FIREBASE.md](docs/SETUP-FIREBASE.md)).
3. `npm run web`. Open two browser profiles (or one normal and one private window) to chat between two accounts.

## Before opening a PR
```bash
npm run typecheck
npm run lint
npm test
```
CI runs the same three commands.

## Guidelines
- **Never commit secrets:** no `.env`, `google-services.json`, keystores or passwords. `.gitignore` covers them; double-check `git status`.
- Protocol or crypto changes: update [docs/PROTOCOL.md](docs/PROTOCOL.md) and [SECURITY.md](SECURITY.md), and keep old payloads parseable (old clients exist).
- Animations: use the shared kit in `src/motion/kit.tsx` (shared values). Don't put Reanimated layout `entering` animations on list rows.
- Keep both interfaces (Veilchat and Veilgram) working. They share stores and the engine.
- Security issues: report them privately, see [SECURITY.md](SECURITY.md).
