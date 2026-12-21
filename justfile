# Task runner for workspace_booking_system - https://just.systems
#
#   just            # list the recipes
#   just ci         # what CI runs for the frontend, locally
#
# Backend recipes read docker/.env when it exists (OAuth values, see
# docker/template.env) and default DATABASE_URL to the MySQL of the compose
# stack (`just db`). Both are local-development values only.

set dotenv-path := "docker/.env"

export DATABASE_URL := env("DATABASE_URL", "mysql://worker:worker@localhost:3306/mrbs")

demo_port := env("DEMO_PORT", "8099")

# List the recipes
default:
    @just --list --unsorted

# --- Frontend (frontend/) ---------------------------------------------------

# Install the frontend dependencies from package-lock.json
[group('frontend')]
[working-directory('frontend')]
fe-install:
    npm ci

# Dev server on :4200, proxies /api to the backend on :5150
[group('frontend')]
[working-directory('frontend')]
fe-dev:
    npm start

# Unit tests once (Karma, headless Chrome, axe-core in every component spec)
[group('frontend')]
[working-directory('frontend')]
fe-test *args:
    npx ng test --watch=false {{ args }}

# Production build -> frontend/dist/frontend/browser (served by the backend)
[group('frontend')]
[working-directory('frontend')]
fe-build:
    npx ng build

# Accessibility lint of all templates, errors only - the CI gate
[group('frontend')]
[working-directory('frontend')]
lint-a11y:
    npm run lint:a11y

# Full ESLint run, including advisory TypeScript warnings
[group('frontend')]
[working-directory('frontend')]
lint:
    npm run lint

# --- Backend (Rust, Loco) ---------------------------------------------------

# cargo build
[group('backend')]
build:
    cargo build

# Start the API on :5150 (serves the built frontend at /)
[group('backend')]
run:
    cargo run -- start

# Run migration/ (users, o_auth2_sessions; the MRBS tables come from backup.sql)
[group('backend')]
migrate:
    cargo run -- db migrate

# List every registered route
[group('backend')]
routes:
    cargo run -- routes

# Backend tests against DATABASE_URL (needs a reachable database, see `just db`)
[group('backend')]
test *args:
    cargo test {{ args }}

# Format the Rust code
[group('backend')]
fmt:
    cargo fmt

# Clippy over all targets
[group('backend')]
clippy:
    cargo clippy --all-targets

# --- Demo (GitHub Pages build) ----------------------------------------------

# Demo on :4200 without a backend (in-browser data)
[group('demo')]
[working-directory('frontend')]
demo:
    npx ng serve --configuration demo

# Build the demo with the Pages base href -> frontend/dist/demo/browser
[group('demo')]
[working-directory('frontend')]
demo-build:
    npm run build:demo

# Build, serve and click through the demo: no /api/ request, no axe violation (needs Playwright)
[group('demo')]
[working-directory('frontend')]
demo-check: demo-build
    #!/usr/bin/env bash
    set -euo pipefail
    mkdir -p serve
    ln -sfn "$PWD/dist/demo/browser" serve/workspace_booking_system
    (cd serve && exec python3 -m http.server {{ demo_port }} --bind 127.0.0.1 >/dev/null 2>&1) &
    server=$!
    trap 'kill $server 2>/dev/null || true' EXIT
    sleep 1
    DEMO_PORT={{ demo_port }} npm run check:demo

# --- Docker (local stack: Dockerfile.dev + MySQL 8) -------------------------

# Start app (:5150) and MySQL (:3306); needs docker/.env (copy docker/template.env)
[group('docker')]
[working-directory('docker')]
up:
    docker compose up -d --build

# Start only MySQL, for `just run` / `just test` on the host
[group('docker')]
[working-directory('docker')]
db:
    docker compose up -d db

# Stop the stack, keep the database
[group('docker')]
[working-directory('docker')]
down:
    docker compose down

# Stop the stack and delete the database volume (backup.sql loads again on next start)
[group('docker')]
[working-directory('docker')]
reset:
    docker compose down -v

# Follow the logs of the stack
[group('docker')]
[working-directory('docker')]
logs:
    docker compose logs -f

# Build the production image (Dockerfile, cargo-chef) as CI does, amd64
[group('docker')]
image tag="workspace-booking-system:local":
    docker build --platform linux/amd64 -t {{ tag }} .

# --- Release and CI ---------------------------------------------------------

# Cut a release from develop: just release 1.2.0 (see docu/releasing.md)
[group('release')]
release version:
    ./release.sh {{ version }}

# What CI runs for the frontend: a11y lint, unit tests, both builds, demo check
[group('release')]
ci: lint-a11y fe-test fe-build demo-check
