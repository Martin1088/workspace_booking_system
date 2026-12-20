# CLAUDE.md

Workspace/room booking system built on the MRBS database schema.
- **Backend:** Rust, loco-rs 0.16 (axum 0.8, SeaORM 1.x, MySQL).
- **Frontend:** Angular 22 SPA in `frontend/`.
- **Login:** OAuth2 via loco-oauth2, with Authentik or Entra ID as the provider.

In production the backend serves the built SPA from `frontend/dist/frontend/browser`.

## Commands

Prefer the `justfile`. `just` lists the recipes; the main ones are `just dev`, `just lint`, `just test`, `just ci`, `just build`, `just update`. It loads `.env` and puts the rustup toolchain on PATH automatically.

Backend (repo root):
- `cargo run -- start`: run the API on :5150. It needs `DATABASE_URL` and the OAuth env vars (see Config). The `cargo loco` alias is **not** configured in this repo (no `.cargo/config.toml`), so `cargo loco …` only works if loco-cli is installed.
- `cargo build`, `cargo fmt --all --check`, `cargo clippy --all-targets`
- `cargo test`: needs a reachable **MySQL** in `DATABASE_URL`, and uses `config/test.yaml`.
- If `cargo` isn't on PATH (Homebrew rustup), use `rustup run stable cargo …` or prepend `$(dirname $(rustup which cargo))` to PATH.

Frontend (`cd frontend`):
- `npm ci`, `npm start` (dev server, proxies `/api` → `localhost:5150` via `proxy.conf.json`), `npm run build`, `npm test`

Docker:
- `docker compose -f docker/docker-compose.yaml up`: app (built from `Dockerfile.dev`) plus MySQL, seeded from backup.sql.
- `Dockerfile`: production image (cargo-chef build, distroless runtime).
- Helm chart: `charts/workspace-booking/`.

## Architecture

- `src/app.rs`: loco `Hooks`, route registration, and the initializers (`axum_session`, `oauth2`).
- `src/controllers/`: route prefixes `/api/auth`, `/api/oauth2`, `/api/read`, `/api/update`, `/api/delete`, `/api/admin`.
- `src/models/_entities/`: **generated** by sea-orm-codegen. Don't hand-edit; put logic in the sibling `src/models/*.rs` files.
- `src/models/oauth_user.rs`: OAuth profile → user mapping, including admin detection via `ADMIN_GROUPS`.
- `src/initializers/axum_session.rs`: MySQL-backed sessions, using the SeaORM pool.
- `src/response_type/`: shared success/error response types.
- `migration/`: creates **only** `users` and `o_auth2_sessions`.
- `frontend/src/app/`: standalone components. Services live in `services/` (`fetch`, `auth`, `admin`, `guard`), and the API base URL is injected via `api-base-url.token.ts`.

## Database gotcha

The `mrbs_*` tables (area, room, entry, repeat, participants) are **not created by migrations**. They come from the SQL dump at `charts/workspace-booking/files/backup.sql`. That one file feeds the Helm ConfigMap, docker-compose, and the docs, so keep it there: Helm `.Files.Get` can only read files inside the chart.

`config/test.yaml` uses `dangerously_recreate: true`, so tests start from migrations only.

## Dependency constraints — don't "fix" these blindly

- **loco-rs is capped at 0.16.** loco-oauth2 0.5 requires `loco-rs ^0.16.3`, so moving to loco 1.x means replacing loco-oauth2.
- **axum_session is pinned to 0.17.1, which is yanked.** loco-oauth2's `axum_session` feature needs `^0.17`. The pin lives only in Cargo.lock, so a plain `cargo update` errors. Use `just update`, which updates everything else. If the lock is ever regenerated, re-pin with `cargo update -p axum_session --precise 0.17.1`.
- `validator` stays at 0.20 to match loco's `Validatable`.
- `reqwest` stays at 0.12 to match loco-oauth2.
- Frontend: upgrade Angular and `@ng-bootstrap/ng-bootstrap` together. ng-bootstrap's major is one behind Angular's (ng-bootstrap 21 goes with Angular 22). Use `ng update` one major at a time.

## Config

- `config/{development,production,test}.yaml` are Tera templates that read env vars: `DATABASE_URL`, `OAUTH_CLIENT_ID`, `OAUTH_CLIENT_SECRET`, `OAUTH_PRIVATE_KEY`, `AUTH_URL`, `TOKEN_URL`, `REDIRECT_URL`, `PROFILE_URL`, `PROTECTED_URL`, `ADMIN_GROUPS`, `JWT_SECRET`.
- Local overrides go in `config/*.local.yaml` or the `[env]` section of `.cargo/config.toml`. Both are gitignored.
- `test.yaml` has dummy OAuth/session initializer values, and the static SPA middleware is disabled so tests boot without a frontend build.
- Never commit real secrets. Note: `development.yaml` still has a hardcoded `OAUTH_CLIENT_SECRET` default; treat it as leaked and rotate it.

## Known state

- 17 of 20 frontend specs are generator stubs that fail with a missing `API_BASE_URL` provider. This predates the upgrade.
- Clippy still reports warnings (mostly `result_large_err`), so CI runs clippy without `-D warnings`.

## Workflow

- `develop` is the integration branch and `main` is the release branch. Work on a feature branch → PR into `develop` → PR `develop` → `main`.
- CI workflows:
  - `.github/workflows/ci.yml`: fmt, clippy, and `cargo test` against a MySQL service, plus the frontend build.
  - `ghcr-docker.yml`: GHCR images, `latest` from main and `develop` from develop.
  - `dockerhub.yaml`: pushes to Docker Hub from main.
