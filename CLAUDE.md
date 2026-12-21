# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

A `justfile` at the repo root wraps the commands below (`just` lists them, grouped into
frontend / backend / demo / docker / release). `just ci` runs what the frontend CI runs: a11y lint,
unit tests, production build, demo build and the demo browser check. Backend recipes read
`docker/.env` if present and default `DATABASE_URL` to the compose MySQL (`just db`).

### Backend (Rust, Loco) - from the repo root

```bash
cargo build
cargo run -- start               # API on :5150, serves frontend/dist/frontend/browser at /
cargo run -- db migrate          # runs migration/ (users, o_auth2_sessions only - see "Database")
cargo run -- routes              # list all registered routes
cargo test                       # tests/ - needs DATABASE_URL to a reachable database
cargo fmt && cargo clippy --all-targets
```

`cargo run --` runs the `workspace_booking_system-cli` binary (Loco's CLI). There is no
`.cargo/config.toml`, so the usual `cargo loco ...` alias is not set up.

### Frontend (Angular 22) - from `frontend/`

```bash
npm ci
npm start                        # dev server :4200, proxies /api -> :5150 (proxy.conf.json)
npx ng build                     # production build -> dist/frontend/browser
npx ng test --watch=false        # Karma + headless Chrome
npx ng test --watch=false --include="**/guard.service.spec.ts"
npm run lint:a11y                # template accessibility rules, errors only - the CI gate
npm run lint                     # everything; TypeScript style findings are warnings, exit 0
```

Don't pass `--browsers=...`: `karma.conf.js` picks `ChromeHeadlessNoSandbox` when running as
root (containers, where Chromium refuses to start sandboxed) and the stock `ChromeHeadless`
everywhere else. Set `CHROME_BIN` if no Chrome/Chromium is on `PATH`.

### Demo (GitHub Pages) - from `frontend/`

```bash
npx ng serve --configuration demo                  # demo on :4200, no backend needed
npm run build:demo                                 # base href /workspace_booking_system/
mkdir -p serve && ln -sfn "$PWD/dist/demo/browser" serve/workspace_booking_system
(cd serve && python3 -m http.server 8099 --bind 127.0.0.1) &
npm run check:demo                                 # Playwright; fails on any /api/ request or axe violation
```

### Local stack

```bash
cp docker/template.env docker/.env                 # fill in OAuth values
cd docker && docker compose up -d                  # app :5150 + MySQL 8 :3306
```

## Architecture

Rust backend on **Loco 0.15** (Axum + SeaORM), **MySQL 8**, Angular 22 frontend with Bootstrap 5,
login through **OAuth2 (Authentik / Entra ID)**. Based on the PHP meeting-room system MRBS, whose
tables it still uses. One image holds both: the backend serves the built SPA
(`server.middlewares.static` + fallback in `config/*.yaml`). `Dockerfile` is the production image
(cargo-chef layer caching, distroless runtime) and the only one CI builds; `Dockerfile.dev` is the
older single-stage build, kept for local debugging (`docker/docker-compose.yaml` uses it).
Both install Node for the frontend build - keep it at 22.22+ (Angular 22), currently 24.
`Dockerfile` pins Rust 1.97: newer compilers reject the `redis` 0.22 crate that Loco 0.15 pulls
in, so don't move it to a floating `latest` tag before upgrading Loco. Helm chart in
`charts/workspace-booking`, deployment notes in `docu/`.

### Backend layout (`src/`)

- `controllers/` - one file per route group. Prefixes: `/api/read` (day/week overview, users),
  `/api/update` (join a room), `/api/delete` (leave), `/api/admin` (areas, rooms),
  `/api/auth` (Loco's email/password + JWT), `/api/oauth2` (Authentik flow).
- `models/` - logic on top of `models/_entities/` (SeaORM-generated, don't hand-edit; regenerate
  with `sea-orm-cli generate entity`). `help_fn.rs` holds the date helpers (`TimeFunctions`).
- `response_type/` - `success.rs` (`ResponseType` -> JSON bodies like `{"result": ...}` or
  `{"message": ...}`) and `error.rs` (`ErrorType`). Return these, not ad-hoc JSON.
- `initializers/` - `axum_session.rs` (MySQL-backed sessions) and `oauth2.rs`
  (`loco-oauth2` client store from `initializers.oauth2` in the config).
- `app.rs` - Loco `Hooks`: routes, initializers, workers.

### Booking model (MRBS)

`mrbs_area` (office/site) -> `mrbs_room` (desks = `capacity`) -> `mrbs_entry` (one bookable day of
one room, 07:00-17:00, stored as Unix timestamps) -> `mrbs_participants` (who joined that entry).
Joining a room on a day without an entry creates the entry first
(`MrbsEntryActiveModel::set_entry_default`). The day overview returns every area with every room
and that day's `entry_id` and participants; the week overview is the day overview for Monday to
Friday of the given date's week. Dates travel as RFC 3339 strings.

### Database

- The **MRBS tables are not created by `migration/`**. They come from `backup.sql` (MRBS schema
  dump), which the MySQL container loads on first start. `migration/` only creates `users` and
  `o_auth2_sessions`.
- `config/test.yaml` defaults `DATABASE_URL` to a **Postgres** URL while the app and compose
  stack use MySQL - set `DATABASE_URL` explicitly for `cargo test`.
- `docker/docker-compose.yaml` builds with the repo root as context and mounts `../backup.sql`
  (paths are relative to `docker/`). The dump only loads into an empty
  `db_data` volume (`docker compose down -v` to start over).

### Authentication

- The SPA's route guard (`frontend/src/app/services/guard.service.ts`) calls
  `GET /api/oauth2/protected`. A valid OAuth session cookie returns
  `{token, name, is_admin, ...}`; the token is a Loco JWT used for the `/api/auth` routes.
- Login: `GET /api/oauth2/authentik` returns the provider URL as text, the browser goes there,
  the provider redirects to `/api/oauth2/authentik/callback/cookie`.
- **Admin** = the user's OAuth `groups` claim contains one of `ADMIN_GROUPS` (comma-separated env
  var), decided in `models/oauth_user.rs`.
- Secrets come from env vars (`OAUTH_CLIENT_ID/SECRET`, `OAUTH_PRIVATE_KEY`, `JWT_SECRET`,
  `AUTH_URL`, `TOKEN_URL`, `REDIRECT_URL`, `PROFILE_URL`, `HOST`). The `default=` values in
  `config/*.yaml` are for local development only - never put real secrets there.

### Frontend (`frontend/src/app/`)

- Standalone components, `@if`/`@for` control flow. Phone first and screen-reader first: the
  look lives in `src/styles.scss` (design tokens, shared classes such as `.page-head`, `.room-list`,
  `.panel`, `.form-panel`); Bootstrap stays only for reboot and utilities (`.visually-hidden`).
  Fonts as in accessible-job-manager: system UI font for text, a Georgia serif stack for
  headings, nothing downloaded. Every component carries
  `ChangeDetectionStrategy.Eager` (added by the Angular 22 migration to keep zone-based behaviour).
- All HTTP goes through three services: `FetchService` (read/update/delete, holds the
  `BehaviorSubject` state the pages subscribe to), `AdminService`, `AuthService`. They inject the
  base URL as the **string token `'API_BASE_URL'`** (`/api/`), not the unused `API_BASE_URL`
  `InjectionToken` in `api-base-url.token.ts`.
- Routes (`app.routes.ts`): `LayoutComponent` shell (tab bar at the bottom on phones, at the top
  from 48rem) behind `GuardService` with `today?date=`, `weekday?date=&office=`, `office-layout`,
  `room/:id?date=` (description, who is in, Join), `room/:id/someone-else`, `room/:id/weekly`, and
  the admin pages `admin-create`, `admin/room/:id`, `admin/office/new`, `admin/office/:id`,
  `admin/office/:areaId/new-room`, `admin/office/:id/floor-plan` behind the functional
  `adminGuard`. `login` and `register` outside. Pages instead of pop-ups throughout.
- Days travel in URLs as `YYYY-MM-DD` (`shared/dates.ts`) and become local noon before
  `toISOString()`, so no time zone moves a booking to the neighbouring day.
- **Announcements**: a success the user caused ("You joined Room 1.02 ...") goes through
  `AnnouncerService.announce`, which the layout renders as a toast inside a `role="status"`
  region; failures go to `FetchService.setInfo`, rendered as `role="alert"`. The mutating service
  calls resolve to `true`/`false`, so pages announce only what the server accepted.
- **Focus and titles**: after a navigation to another path the layout moves focus to the page's
  `h1` (query-only changes, such as the next day, keep focus on the button). `AppTitleStrategy`
  sets the document title from the route's `title`; routes without one (a day, a room) call
  `AppTitleStrategy.set` once their data is there.
- Floor plans: an uploaded picture plus a one-sentence description used as its alt text
  (`GET read/floorplans`, `POST admin/floorplan/{id}`); without an upload the offices page falls
  back to `assets/<area name lowercased>.jpeg` (relative, so a base href works).

### Demo build

The `demo` configuration in `angular.json` swaps `app.config.ts` for `app.config.demo.ts`, which
binds `HttpBackend` to `DemoBackend` (`src/app/demo/`). Every `/api/*` call is answered in the
browser from `DemoDb` (in-memory seed data, reset on reload); the login page shows a role picker
instead of OAuth, and a demo bar switches role and resets. Hash routing, because Pages has no
rewrite to `index.html`. `DEMO_MODE` / `DEMO_CONTROLS` default to `false` / `null`, so the
production bundle contains no seed data. Details in `docu/demo.md`.

**Rule:** a new `HttpClient` call needs a matching entry in `ROUTES` in `demo-backend.ts`,
otherwise the demo answers 404 and `check:demo` fails. `DemoBackend` hands out data and applies
trivial mutations; it does not copy validation or permission logic from the backend.

## Known gaps between frontend and backend

The frontend calls endpoints the backend does not route (they work only in the demo):
`POST /api/admin/updatearea/{id}`, `POST /api/admin/updateroom` (the backend has
`/updateroom/{id}`), `GET /api/read/floorplans` and `POST /api/admin/floorplan/{id}` (body
`{image, description}`, the image as a data URL; until the backend has them, the offices page shows
the deploy-time pictures). Fix both sides together when touching these.

## Testing

- **Frontend specs** use `src/testing/test-providers.ts` (`testProviders`): HttpClient on
  `HttpTestingController`, a router and `'API_BASE_URL'`. Use it in every new spec, and assert
  requests with `HttpTestingController` instead of letting them fail. `GuardService`,
  `FetchService`, `DemoBackend`, `shared/dates.ts` and the booking pages have behaviour tests
  (data from `src/testing/sample-areas.ts`, flushed through `HttpTestingController`; `settle()`
  lets the awaited service calls finish). Pages with route params use `RouterTestingHarness`.
- **Backend tests** (`tests/`) are Loco's generated auth/model tests with `insta` snapshots
  (`tests/**/snapshots/`). Review snapshot changes with `cargo insta review`.

## Accessibility

Three automated layers, each catching what the one below cannot:

- **Template lint** (`npm run lint:a11y`, CI gate) - angular-eslint's accessibility preset over
  every `.html` in `src/` (`eslint.config.js`). All templates pass, so any finding is a regression.
- **axe-core in component specs** - every component spec ends with
  `it('has no axe violations', ...)` calling `expectNoAxeViolations(fixture)` from
  `src/testing/a11y.ts`. Add it to every new component spec. The helper switches off page-level
  rules (landmarks, h1, lang, title), which mean nothing for a fragment, and reports
  id/impact/selector instead of node HTML. The specs render without data.
- **Full-page axe on the demo** (`tools/demo-network-check.mjs`, `npm run check:demo`) - every page
  as both roles, complete and filled with the seed bookings, WCAG 2.1 A/AA plus axe's
  best-practice rules (one `main`, one `h1`, everything inside landmarks). It also checks that
  the skip link is the first Tab stop after the demo bar and moves focus to `#main-content`.
  Runs at phone size (390 px) plus a wide pass, and walks the flows: Join and Leave (the
  announcement, focus staying on the button), a weekly booking with its error, a floor-plan
  upload whose description must come back as the picture's alt text.

Automated rules catch roughly a third of real barriers; keyboard and screen-reader passes are
still manual. Rules for templates:

- **Landmarks** - `LayoutComponent` holds the skip link, `<header>` (tab bar) and
  `<main id="main-content" tabindex="-1">`; pages outside the layout (`login`, `register`) wrap
  themselves in `<main>`. The skip link focuses `#main-content` itself, because with hash
  routing a plain `href="#main-content"` would be read as a route.
- **Headings** - exactly one `<h1>` per page (the page title), cards `<h2>`, sub-sections `<h3>`.
  Keep Bootstrap's look with a class (`<h1 class="h2">`) instead of picking the level by size.
- **Labels** - every input and select has a `<label for>`; ids must be unique on the page.
  Repeated blocks build ids from the record id (`'office-' + area.id`). Errors are linked with
  `aria-describedby` and `aria-invalid`, and the submit handler moves focus to the first bad field.
- **Buttons** - actions are `<button type="button">`, never a clickable `<a>` without `href`.
  Repeated buttons ("Join", "Leave", "Remove") carry a `visually-hidden` suffix naming their
  target, and the visible text stays the start of the name (WCAG 2.5.3). A button that shows only a spinner while
  loading keeps a `visually-hidden` text, so it never has an empty name. A busy button gets
  `aria-disabled="true"`, not `disabled`, so it keeps focus; one that turns from Join into Leave
  stays the same element (`@for` tracked by id), so focus stays on it.
- **Confirmations** - deleting asks on the page (`.confirm`), never `window.confirm`: the demo
  check fails on any dialog.
- **Tables** - `<th scope="col">`, a `visually-hidden` `<caption>` where the context is not obvious.
- **Meaning not by colour alone** - a full room says "Full." in its status text; the visual
  "Full" label where the button would be is `aria-hidden`.
- **Images** - a floor plan's alt text is the admin's description; the upload form requires it.
- **Contrast** - use the tokens in `styles.scss` (contrast noted there); no new hardcoded greys.
- **Active nav link** - `ariaCurrentWhenActive="page"` next to `routerLinkActive`.

## CI (`.github/workflows/`)

- `frontend.yml` - `lint:a11y`, `ng test`, production build, demo build and `check:demo` on PRs
  and pushes to main/develop.
- `demo-pages.yml` - `lint:a11y`, builds the demo, runs `check:demo`, deploys to GitHub Pages on pushes to
  `main` touching `frontend/` (one-time: Settings -> Pages -> Source: GitHub Actions).
- `ghcr-docker.yml` - builds `Dockerfile` only: `:develop` from `develop`, `:main` from `main`;
  pull requests build without pushing. Don't add `Dockerfile.dev` back to CI.
- **All image builds are `linux/amd64` only** (here and in `release.yml`): arm64 runs under
  QEMU on GitHub's runners and takes well over an hour for the Rust dependencies.
- `release.yml` - on a pushed `v*` tag: checks tag = `Cargo.toml` = chart `appVersion`, runs the
  frontend tests, pushes `vX.Y.Z` and `latest` (not for pre-releases) to GHCR and, if the
  `DOCKERHUB_*` secrets are set, Docker Hub.

## Releases and changelog

`./release.sh <version>` (from `develop`) bumps `Cargo.toml`, `Cargo.lock` and the Helm chart,
turns `## [Unreleased]` in `CHANGELOG.md` into the version's section, merges `develop` into `main`
through a PR, tags `main`'s merge commit and creates the GitHub release; the tag triggers
`release.yml`. Details in `docu/releasing.md`.

**A user-facing change adds its line under `## [Unreleased]` in `CHANGELOG.md` in the same
commit** (`Added` / `Changed` / `Fixed`) - never reconstructed at release time. Don't edit the
version in `Cargo.toml` by hand; the release script owns it.

## Conventions

- Commit subjects in Conventional Commits style (`feat:`, `fix:`, `chore:`, `test:`, `ci:`, `docs:`).
- Node 24 (Angular 22 needs `^22.22.3 || ^24.15 || >=26`).
- Keep `frontend/package-lock.json` committed and use `npm ci`.
