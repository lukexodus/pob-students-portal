# Student Portal — CBNHS Poblacion

A school management system for a Philippine public high school: attendance, grades,
inventory, class sections and a small class feed. Written in 2023 for CBNHS Poblacion; it was
never put into service there. The build that did run in production is the GARSH one, in
`garshs-portal-api` and `garshs-portal-client`.

**Status:** never deployed. Security-hardened in December 2026 after a JWT signing key was
found committed to this public repository — see
[`SECURITY-postmortem-2026-12.md`](SECURITY-postmortem-2026-12.md). Kept public as a
reference.

## What it does

- **Attendance** — per-section daily recording, settings per school year.
- **Grades** — subject grades, GWA computation, report exports (Excel and PDF).
- **Inventory** — school property tracking with QR labels.
- **Sections and subjects** — per school year, with advisers and subject teachers.
- **Feed** — a small class-scoped social feed.

There is no student data in this repository, and none should ever be added. The seeder
creates placeholder records only.

## Stack

| Layer | Choice |
| --- | --- |
| API | Node.js, Express 4, MongoDB driver 5 |
| Auth | JWT (RS256) via `passport-jwt`, bcrypt password hashes |
| Client | React 18, Vite, Tailwind, shadcn/ui |
| Tests | Node's built-in `node:test` runner |

## Quick start

Requires Node 20+ and a MongoDB instance.

```bash
cp .env.example .env          # then fill in DB_STRING and the JWT keys
npm ci
npm run seed                  # 1 admin, 1 teacher, 12 demo students
npm start                     # http://localhost:5000
# login: POST /api/v1/users/login  { email, password }
```

Generate the keys once, outside the repository:

```bash
openssl genrsa -out jwt-private.pem 2048
openssl rsa -in jwt-private.pem -pubout -out jwt-public.pem
# then point JWT_PRIVATE_KEY_PATH / JWT_PUBLIC_KEY_PATH at them
```

Demo accounts created by the seeder (`npm run seed`), all with password `demo1234`:

| Role | Email |
| --- | --- |
| Super admin | `admin@demo.local` |
| Teacher / adviser | `teacher@demo.local` |
| Student | `student01@demo.local` … `student12@demo.local` |

Docker alternatives:

```bash
docker compose up -d mongo
docker compose --profile seed run --rm seed
docker compose up api
```

## Configuration

Everything sensitive comes from the environment; nothing is read from a file in the
repository. See [`.env.example`](.env.example).

| Variable | Purpose |
| --- | --- |
| `DB_STRING` | MongoDB connection string |
| `JWT_PRIVATE_KEY` / `JWT_PRIVATE_KEY_PATH` | RS256 signing key (PEM contents or a path) |
| `JWT_PUBLIC_KEY` / `JWT_PUBLIC_KEY_PATH` | RS256 verification key |
| `RECAPTCHA_SECRET_KEY` | Server-side only; never shipped to the browser |
| `CLIENT_URL` | Allowed CORS origin |

The API refuses to start if the JWT keys are missing, rather than falling back to a file.

## Tests

```bash
npm test                                        # 20 tests, no services needed
DB_STRING=mongodb://127.0.0.1:27017 DB_NAME=x npm test   # 28 tests, including HTTP
```

Three layers, in order of what they can catch:

- **Contract** — a token signed by any key other than the configured one is rejected, plus
  HMAC and `alg:none` confusion, expiry reporting, and refusal to start without keys.
- **Static gates** — `config/authz.js` lists every endpoint reachable without a token, with a
  reason, and `config/authorization.js` lists every mutation any signed-in account can
  perform, with a verdict. The suite fails when code and either table disagree.
- **HTTP** — `supertest` against the real handlers, with fixtures from `seed.js`. The database
  comes from `DB_STRING`/`DB_NAME`; without them these tests are reported as skipped rather
  than silently absent. CI runs a `mongo:7` service so they always execute there.

## Security

- `gitleaks` runs in CI and in a pre-commit hook (`scripts/setup-hooks.sh`).
- `SECURITY-postmortem-2026-12.md` records what was exposed, for how long, and what was not.
- Report a problem by opening an issue; do not open a public issue for anything exploitable
  in a live deployment.

## Layout

```
server.js            Express entry point, serves the API and client/public
routes/              71 endpoints: index.js (43), users.js (16), attendance.js (12)
lib/token.js         Key loading, JWT issuance and verification
lib/utils.js         Password hashing and shared helpers
config/              Database connection, passport strategy
seed.js              Synthetic demo dataset
test/token.test.js   JWT contract regression tests
client/              React application (Vite)
```

## Known limitations

- The client build (`npm run build`, which runs `tsc` first) is untested against current
  TypeScript; the admin UI should be considered source reference rather than a working build.
- No CI job runs the test suite yet; only the secret scan is automated.
- Schema changes were made by one-off scripts (`add*.js`, `fix.js`) rather than migrations.
- The 71 endpoints have no characterization tests; only the auth path is covered.

## License

ISC. See [`LICENSE.txt`](LICENSE.txt) if present, otherwise the `license` field in
`package.json`.
