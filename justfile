# Workspace Booking System — common tasks. Run `just` to list recipes.

set dotenv-load

# Put the rustup toolchain on PATH when `cargo` isn't (e.g. Homebrew rustup).
export PATH := shell('d=$(dirname "$(rustup which cargo 2>/dev/null)" 2>/dev/null); if [ -n "$d" ] && [ "$d" != "." ]; then printf "%s:%s" "$d" "$PATH"; else printf "%s" "$PATH"; fi')

compose := "docker compose -f docker/docker-compose.yaml"

# List available recipes
default:
    @just --list --unsorted

# Fetch Rust crates and install frontend dependencies
[group('setup')]
setup:
    cargo fetch
    cd frontend && npm ci

# Run the backend API on :5150 (development config)
[group('dev')]
backend:
    cargo run -- start

# Run the Angular dev server (proxies /api to :5150)
[group('dev')]
frontend:
    cd frontend && npm start

# Run backend and frontend together; Ctrl-C stops both
[group('dev')]
dev:
    #!/usr/bin/env bash
    set -euo pipefail
    cargo run -- start &
    backend_pid=$!
    trap 'kill $backend_pid 2>/dev/null || true' EXIT INT TERM
    cd frontend && npm start

# Build the frontend and a release backend binary
[group('build')]
build:
    cd frontend && npm run build
    cargo build --release

# Format Rust code
[group('quality')]
fmt:
    cargo fmt --all

# Check formatting and run clippy
[group('quality')]
lint:
    cargo fmt --all --check
    cargo clippy --all-targets

# Run backend tests (needs a MySQL DATABASE_URL), e.g. `just test users`
[group('test')]
test *args:
    cargo test {{ args }}

# Run frontend unit tests headless
[group('test')]
test-frontend:
    cd frontend && npx ng test --watch=false --browsers=ChromeHeadless

# Everything CI runs: lint, backend tests, frontend build
[group('test')]
ci: lint test
    cd frontend && npm ci && npm run build

# Apply SeaORM migrations to DATABASE_URL
[group('db')]
migrate:
    cargo run -- db migrate

# Start only MySQL (seeded from charts/workspace-booking/files/backup.sql)
[group('db')]
db-up:
    {{ compose }} up -d db

# Start the full docker-compose stack
[group('docker')]
up:
    {{ compose }} up --build

# Stop the docker-compose stack
[group('docker')]
down:
    {{ compose }} down

# Follow docker-compose logs
[group('docker')]
logs:
    {{ compose }} logs -f

# Build the production image
[group('docker')]
docker-build tag="workspace-booking-system:local":
    docker build -t {{ tag }} .

# Lint the Helm chart
[group('deploy')]
helm-lint:
    helm lint charts/workspace-booking

# Update deps within semver ranges, keeping the yanked axum_session 0.17.1 pin
[group('deps')]
update:
    #!/usr/bin/env bash
    set -euo pipefail
    # A plain `cargo update` re-resolves everything and rejects the yanked
    # axum_session, so update every other locked registry package explicitly.
    specs=$(python3 -c 'import tomllib; d = tomllib.load(open("Cargo.lock", "rb")); print(" ".join("-p " + p["name"] + "@" + p["version"] for p in d["package"] if "source" in p and p["name"] != "axum_session"))')
    cargo update $specs
    cd frontend && npm update

# Remove build artifacts
clean:
    cargo clean
    rm -rf frontend/dist frontend/.angular
