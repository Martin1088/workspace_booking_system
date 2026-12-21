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

- A demo of the frontend on GitHub Pages: the whole app with sample data and no
  server. Visitors pick a role (user or admin) instead of signing in; a demo bar
  switches role and resets the data. See `docu/demo.md`.
- Release process: `./release.sh <version>` sets the version, writes this
  changelog's section, merges `develop` into `main`, tags and creates the GitHub
  release. The tag publishes the image as `vX.Y.Z` and `latest` on GHCR and
  Docker Hub.
- Images report their commit next to the version (`0.2.0 (abc1234…)`).

### Changed

- Frontend on Angular 22 (from 19), ng-bootstrap 21, Bootstrap 5.3.9. Needs
  Node 22.22 or newer.
- CI builds only the small production image (`Dockerfile`, cargo-chef,
  distroless). `develop` publishes `:develop`, `main` publishes `:main`, and
  `latest` now means the newest release rather than the newest commit on `main`.
  `Dockerfile.dev` stays for local debugging and is no longer built in CI.
- Docker Hub receives only release images; the per-commit `:1.1` tag is gone.
- Pull requests build the image for amd64 only (about 10 minutes instead of
  about 1 h 40 min); pushed images are still amd64 and arm64.

### Fixed

- Admin page: the messages after creating a room were never shown.
- The week view no longer fails when it is opened before the day view.
- Office floor plans load when the app is served under a sub-path.
- `npm start` now forwards `/api` to the backend (`proxy.conf.json` was ignored
  because `angular.json` held the `serve` settings twice).
- `docker compose up --build` works again, seeds the MRBS tables from
  `backup.sql`, and starts the app only once MySQL answers.
- The production image builds again: Rust is pinned to 1.97, because newer
  compilers reject the `redis` crate that Loco 0.15 depends on.
