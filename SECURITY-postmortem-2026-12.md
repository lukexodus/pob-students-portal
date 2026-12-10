# Postmortem: a JWT signing key in a public repository

**Date:** 2026-12-10 · **Author:** Adrian Luke Labasan · **Severity:** High
(authorization bypass) · **Status:** code fixed and history purged; external credential
revocation outstanding

This document is duplicated in the three public repositories that make up the system —
`pob-students-portal`, `garshs-portal-api`, `garshs-portal-client` — because a reader
landing on any one of them deserves the disclosure.

## Summary

An RSA private key used to sign JSON Web Tokens was committed to this project on
2023-02-12, in its first commits, and stayed in git history after being deleted from the
working tree. The same keypair was reused for the second school's deployment, so one leaked
key covered both.

Because the repositories are public, anyone could read that key and mint a valid token for
any user — including an administrator — on any deployment using it. No password, no second
factor, no rate limit in the way.

A second, independent leak was found in the same review: a reCAPTCHA **secret** key was
committed in the client bundle, and `/verify-recaptcha-token` read the secret from
`req.body`. The server trusted a secret supplied by the caller, which made the check
meaningless as a control even before it leaked.

## Impact

| Exposed | Consequence |
| --- | --- |
| `id_rsa_priv.pem` (JWT signing) | Forge a token for any account, including admin. Full authentication bypass |
| `RECAPTCHA_SECRET_KEY` (client + API) | Verification proved nothing; secret usable by anyone |
| `.env` with `DB_STRING`, `DB_STRING_PROD` | MongoDB connection strings recoverable from history |

## Not exposed

Checked explicitly, rather than assumed:

- No student names, grades, LRNs or attendance records in tracked files or in added-file
  history.
- No password material: passwords are bcrypt-hashed in the database and never entered the
  repository.
- No evidence of exploitation was found. Both deployments had been taken offline before
  remediation.

## Timeline (UTC, approximate where noted)

| When | What |
| --- | --- |
| 2023-02-10 | Repository created |
| 2023-02-12 | Private key, public key and `.env` committed in the first commits |
| 2023-02 → 2023-04 | `.env` modified repeatedly while tracked |
| 2026-12 | Repositories made public. Exact publication date not recorded — that gap is itself a finding |
| 2026-12-10 09:20 | Found during a security review of the repository set, by reading code, not by monitoring |
| 2026-12-10 09:26 | Code changed: keys and reCAPTCHA secret moved to the environment |
| 2026-12-10 09:27 | History rewritten with `git filter-repo`; key and `.env` removed, reCAPTCHA keys redacted |
| 2026-12-10 09:28 | Force-pushed. `pob-students-portal` 179 → 177 commits |
| 2026-12-10 09:29 | Verified: `gitleaks` reports no leaks on any of the three repositories; key file returns 404 from the API |

## Root cause

1. **Key material treated as source code.** The keypair was generated into the repository
   for convenience and read at runtime with `fs.readFileSync`.
2. **Deleting a file is not remediation.** Removing `id_rsa_priv.pem` from the working tree
   left it in every prior commit.
3. **One keypair, two deployments.** Reuse turned a single mistake into two compromised
   systems.
4. **A secret in the browser.** The reCAPTCHA secret was shipped to the client and echoed
   back by the API, so the API never had an independent secret at all.
5. **No automated detection.** `.gitignore` already listed `.env`, which only prevents
   *future* adds; nothing scanned history. The leak was found by a human reading code,
   four years later.

## What changed

- `lib/utils.js` and `config/passport.js` read `JWT_PRIVATE_KEY` / `JWT_PUBLIC_KEY` (PEM
  contents) or `*_PATH`, and throw a clear error when unset instead of silently loading a
  file from the repository.
- `/verify-recaptcha-token` reads `RECAPTCHA_SECRET_KEY` from the environment, ignores any
  client-supplied secret, sends the verification as a POST body rather than a query string,
  and returns the actual result. It previously returned `success: true` unconditionally and
  reported `res.data`, which was undefined.
- Client configuration exposes only the public site key.
- `.env.example` documents every variable; `.gitignore` covers `*.pem` and `.env.*`.
- A `gitleaks` CI job scans full history on every push and pull request.

## Outstanding

- **Revoke the reCAPTCHA keypair** in the Google admin console. Removing it from git does
  not invalidate it.
- **Rotate or delete the MongoDB users** referenced by `DB_STRING_PROD`, and review the
  cluster's access list and connection log for the exposure window.
- ~~`gitleaks` pre-commit hook~~ — done: `.githooks/pre-commit`, installed per clone with
  `scripts/setup-hooks.sh`. CI runs the same scan over full history.
- ~~Regression test~~ — done: `test/token.test.js`. It asserts that a token signed by any
  key other than the configured one is rejected, plus HS256 confusion and `alg:none`. It
  deliberately does **not** commit the historical key as a fixture — it generates fresh
  keypairs, which tests the same property without putting a secret back in the repository.
- If old blobs must be unreachable rather than merely unpushed, ask GitHub Support to purge
  cached views of the rewritten commits.

## Lessons

- Secrets are configuration. A repository is source.
- Client-side secrets are not secrets; they are public strings with a misleading name.
- Rotation is the fix. Deletion is housekeeping. A history rewrite is neither, once the
  value has been public.
- If a control takes its secret from the caller, it is not a control.

## If you forked or cloned this repository

Your copy still contains the key. It is compromised and must be treated as such: rotate the
keypair and any credentials in `.env` before running anything from those clones. Force-
pushing the rewritten history does not reach your clone.
