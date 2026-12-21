# Changelog

All notable changes to this project are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
maintained by hand: an entry belongs in the same commit as the change it
describes. Versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html); a released version
is a git tag `vX.Y.Z`, and `./release.sh` is what creates one (see
[docu/releasing.md](docu/releasing.md)).

**Nothing has been released yet.** `[Unreleased]` is what the first tag will
publish. Earlier work predates this file and is only in the git log.

## [Unreleased]

### Added

- A page per room (`/room/:id`): description, who is in, Join, and "Book for
  someone else" and "Book every week" as their own pages instead of pop-ups.
- Floor-plan upload for admins: a picture plus a one-sentence description, which
  screen readers read in its place. Works in the demo; the backend endpoint is
  still to come (see CLAUDE.md, "Known gaps").
- Every page sets a document title, confirmations are announced to screen
  readers, and focus moves to the page heading after navigating.
- A demo of the frontend on GitHub Pages: the whole app with sample data and no
  server. Visitors pick a role (user or admin) instead of signing in; a demo bar
  switches role and resets the data. See `docu/demo.md`.
- Release process: `./release.sh <version>` sets the version, writes this
  changelog's section, merges `develop` into `main`, tags and creates the GitHub
  release. The tag publishes the image as `vX.Y.Z` and `latest` on GHCR and
  Docker Hub.
- Images report their commit next to the version (`0.2.0 (abc1234…)`).
- A skip link ("Skip to main content") as the first Tab stop on every signed-in
  page, and page landmarks (`header`, `main`) for screen-reader navigation.
- Automated accessibility checks in CI: angular-eslint's template rules, axe-core
  in every component test, and axe on every page of the demo for both roles.
- A `justfile` with recipes for the frontend, backend, demo, Docker stack and
  releases; `just ci` runs the frontend CI checks locally.

### Changed

- New phone-first, screen-reader-first design: a tab bar at the bottom, offices
  stacked one below the other, one line and one Join/Leave button per room, room
  descriptions moved to the room page. The week is one section per day for one
  office. System font for text, serif headings.
- Frontend on Angular 22 (from 19), ng-bootstrap 21, Bootstrap 5.3.9. Needs
  Node 22.22 or newer.
- CI builds only the small production image (`Dockerfile`, cargo-chef,
  distroless). `develop` publishes `:develop`, `main` publishes `:main`, and
  `latest` now means the newest release rather than the newest commit on `main`.
  `Dockerfile.dev` stays for local debugging and is no longer built in CI.
- Docker Hub receives only release images; the per-commit `:1.1` tag is gone.
- Images are built for linux/amd64 only (about 10 minutes instead of about
  1 h 40 min); arm64 images are no longer published.

### Fixed

- Accessibility: every form field has a label (date pickers, the weekly
  repeat slider, the default-entry and delete-range dates); labels in the
  per-day booking cards point to their own fields instead of the first card's.
- Accessibility: each page has one top-level heading and a consistent heading
  order; the OAuth login is a real button and reachable by keyboard; the login
  buttons have enough contrast on the blue panel.
- Accessibility: "Delete" buttons say whom they remove and from which room, a
  fully booked room is announced, buttons keep a name while loading, and the
  active navigation link is announced as the current page.
- Admin page: the messages after creating a room were never shown.
- The week view no longer fails when it is opened before the day view.
- Office floor plans load when the app is served under a sub-path.
- `npm start` now forwards `/api` to the backend (`proxy.conf.json` was ignored
  because `angular.json` held the `serve` settings twice).
- `docker compose up --build` works again, seeds the MRBS tables from
  `backup.sql`, and starts the app only once MySQL answers.
- The production image builds again: Rust is pinned to 1.97, because newer
  compilers reject the `redis` crate that Loco 0.15 depends on.
