# Releasing

A release is a git tag `vX.Y.Z`. The version in `Cargo.toml`, the changelog
section, the Helm chart's `appVersion` and the published images all follow from
it, and one command makes it:

```bash
git switch develop && git pull
./release.sh 0.2.0
```

Needs `git`, `cargo` and an authenticated `gh` (GitHub CLI).

## What the script does

1. Refuses to start unless `cargo` and `gh` are installed, the working tree is
   clean, `develop` is checked out and in sync with the remote, the tag does not
   exist yet, and `## [Unreleased]` in `CHANGELOG.md` has entries.
2. Sets the version: the `[package]` version in `Cargo.toml`, this workspace's
   entries in `Cargo.lock` (`cargo update --workspace`), and `version` /
   `appVersion` in `charts/workspace-booking/Chart.yaml`.
3. Renames `## [Unreleased]` to `## [0.2.0] - <today>`, drops the subsections
   that stayed empty, and opens a fresh `Unreleased` block above it.
4. Commits `chore(release): 0.2.0` and pushes `develop`.
5. Opens a PR from `develop` into `main` with `gh pr create` and merges it with
   `gh pr merge --merge`.
6. Tags **`main`'s resulting merge commit** as `v0.2.0`, with the changelog
   section as the annotated tag message, and pushes the tag.
7. Creates the GitHub release with `gh release create --notes-from-tag`, which
   is why the notes live in the tag message.

Overrides: `RELEASE_BRANCH` (default `develop`), `MAIN_BRANCH` (`main`),
`REMOTE` (`origin`), and `ALLOW_EMPTY_CHANGELOG=1`.

If a step after the push fails, the script says what is already done and what to
finish by hand (for example: merge the PR, then tag `main`'s new tip and push the
tag).

### Why the tag moves to the merge commit

A GitHub PR merge always adds a commit to `main`. Tagging the commit made on
`develop` would leave `main` one commit past the tag, and `git describe --tags`
on `main` would no longer print the release. Tagging `main`'s tip after the
merge keeps it exact, and the tag is only cut once the content is on `main`.

## The changelog

[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), written by hand.

**The rule that makes it worth having:** an entry goes into `## [Unreleased]`
in the same commit as the change it describes, under `Added`, `Changed` or
`Fixed`. A changelog reconstructed from `git log` at release time is a list of
commits with extra steps.

## Commits

Conventional Commits as a convention, not a gate:

```
feat: book a desk for several weeks at once
fix: week view on an empty office
docs: releasing guide
chore: Angular 22
```

## Where the version comes from

`Cargo.toml` is the source. The backend reads it at compile time
(`env!("CARGO_PKG_VERSION")` in `src/app.rs`) and prints it with the commit,
which the image build passes in as `BUILD_SHA`: `0.2.0 (abc1234…)`. Between
releases `Cargo.toml` keeps the last released version; the image tags
(`:develop`, `:main`, `:sha-…`) say which commit it is.

## The images

Pushing a `v*` tag starts `.github/workflows/release.yml`:

1. checks that the tag, `Cargo.toml` and the chart's `appVersion` agree,
2. runs the frontend tests (the image build runs none),
3. builds `Dockerfile` for `linux/amd64` and `linux/arm64` and pushes
   - `ghcr.io/martin1088/workspace-booking-system:vX.Y.Z` and `:latest`
   - `martinjurk/workspace-booking-system:vX.Y.Z` and `:latest` (Docker Hub,
     only when the `DOCKERHUB_USERNAME` / `DOCKERHUB_TOKEN` secrets are set).

A pre-release tag such as `v1.0.0-rc1` does not move `latest`.

The arm64 half runs under QEMU emulation and takes the longest, over an hour
without a warm cache. It shares its build cache with the `main` builds, so a
release right after a green `main` is faster.

Between releases, `.github/workflows/ghcr-docker.yml` publishes the same
`Dockerfile` as `:develop` (from `develop`) and `:main` (from `main`). Pull
requests build it for amd64 only and push nothing. `Dockerfile.dev` is for local
debugging (`docker/docker-compose.yaml`) and is not built in CI.

## Before the first release

- Protect `main` with a ruleset (Settings → Rules → Rulesets): require a pull
  request (0 approvals, so the script's `gh pr merge` goes through), block force
  pushes and deletion. The script assumes `main` only changes through PRs.
- Optional: add `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` as repository secrets
  to publish to Docker Hub too.
