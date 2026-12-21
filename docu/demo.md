# Frontend demo (GitHub Pages)

Live: https://martin1088.github.io/workspace_booking_system/

The demo is the whole Angular frontend running with **no backend**. Every
`/api/*` request is answered in the browser from sample data. It needs no Rust,
no MySQL and no Authentik, only Node.

## How it works

- `angular.json` has a `demo` build configuration that swaps `src/app/app.config.ts`
  for `src/app/app.config.demo.ts` (`fileReplacements`).
- That config binds Angular's `HttpBackend`, the one token every `HttpClient` call
  goes through, to `DemoBackend` (`src/app/demo/demo-backend.ts`). The services,
  the guard and the components are unchanged; they simply never reach a server.
- `DemoDb` (`src/app/demo/demo-db.ts`) holds the sample offices, rooms, colleagues
  and bookings **in memory**. A page reload starts from the seed again.
- The login page shows a role picker instead of OAuth: *Alex Demo (user)* or
  *Sam Admin (admin)*. The yellow demo bar on every page switches role and resets
  the data.
- Hash routing (`#/today`), because GitHub Pages cannot send unknown paths back to
  `index.html`.
- `demo-assets/assets/*.jpeg` are sample floor plans for the *Offices* page,
  copied into the demo build only. `DemoDb` seeds them as uploaded plans with a
  description; an admin can upload another picture, which stays in memory as a
  data URL until the next reload.
- The production build never compiles `app.config.demo.ts`, so no seed data ends up
  in the real bundle. `DEMO_MODE` and `DEMO_CONTROLS` default to `false`/`null` there.

**Rule for new features:** a new `HttpClient` call needs a matching route in
`ROUTES` in `demo-backend.ts`. Otherwise the demo answers 404 and the check below fails.

## Run it locally

```bash
cd frontend
npm ci
npx ng serve --configuration demo      # http://localhost:4200
```

## Build and check the static bundle

```bash
cd frontend
npm run build:demo                     # base href /workspace_booking_system/
mkdir -p serve && ln -sfn "$PWD/dist/demo/browser" serve/workspace_booking_system
(cd serve && python3 -m http.server 8099 --bind 127.0.0.1) &
npm run check:demo                     # needs Playwright + Chromium
kill %1 && rm -rf serve
```

`check:demo` (`tools/demo-network-check.mjs`) opens the bundle in Chromium, picks
both roles, visits every page, books a desk and cancels it. It fails on any request
to `/api/`, on any console error, and on any axe-core violation (WCAG 2.1 A/AA plus
best practices) on a page; it also checks the skip link. `just demo-check` builds,
serves and runs it in one step. The same check runs on every pull request
(`frontend.yml`).

## Deployment

`.github/workflows/demo-pages.yml` builds, runs the check and publishes to Pages on
every push to `main` that touches `frontend/`, or by hand (Actions → "Demo (GitHub
Pages)" → Run workflow).

**One-time setup:** repository Settings → Pages → Build and deployment → Source:
**GitHub Actions**.
