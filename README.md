# Cipher Workbench

Public monorepo for the React-compatible frontend, FastAPI backend, and manual release pipeline. Deployment images remain private in GHCR.

Educational cryptography workspace for Caesar, Vigenère, Playfair, Affine,
Columnar Transposition, Hill, DES, RSA, and Diffie–Hellman.

- [Production](https://cipher-workbench.onrender.com)
- [Staging](https://cipher-workbench-staging.onrender.com)
- [Frontend guide](frontend/README.md) · [Backend reference](backend/README.md)

This is the canonical workspace for new changes. The sibling `cipher-workbench-fe`
and `cipher-workbench-be` repositories are retained for recovery only; edit
`frontend/` and `backend/` here. See [local migration and recovery](docs/LOCAL_MIGRATION.md).

```text
frontend/     React-compatible UI (Preact runtime) + TypeScript + Vite
backend/      Python 3.12 + FastAPI
deploy/       Render release and verification tools
.github/      checks, staging builds, and production promotion
```

## Development and release

Work on `feature/*` branches, verify locally, then merge into `dev`. Promote to `staging` only after checks pass. Test the deployed staging image before merging into `main`; production promotion is manual and reuses the verified image digest. See [deployment instructions](docs/DEPLOYMENT.md) for account setup, commands, release gates, and rollback.

The public image serves both the UI and `/api/*` from one origin. It runs without a database, and uses process-wide resource limits suitable for a small educational demo. This is an educational cryptography tool; its algorithms and demonstrations are not a replacement for production cryptographic protocols.

Public Hill requests are limited to 16 KiB of UTF-8 text to bound per-block trace
CPU and memory. Public DES accepts 16 KiB plaintext and the complete padded ciphertext (32,784
hex characters). Caesar, Vigenère, Playfair, Affine and Columnar public text/files
are limited to 64 KiB, with string keys up to 2 KiB; Playfair decrypt accepts 128 KiB ciphertext to accommodate filler expansion. Non-public limits are unchanged.
RSA PEM operations use at most two disposable processes, with an eight-second
wall deadline and Linux limits of four CPU seconds and 256 MiB per worker.
API body uploads have a
10-second idle timeout and a 30-second total deadline; these limits apply only
to receiving the body, not to algorithm execution or hosting cold starts.

API responses, including downloads and errors, use `Cache-Control: no-store`.
Public mode disables Swagger, ReDoc and OpenAPI routes; local non-public mode
retains API documentation. DES analysis has a 120-second deadline and supports
stopping and retrying without discarding the cipher result.

History is stored only in the current browser, expires after one hour, and does not retain private keys or original uploaded file contents. Clearing site data removes it. Staging and production use different origins and therefore separate browser histories.

The home page asks you to choose an algorithm. Shared links open the selected
algorithm, encrypt/decrypt mode and RSA tab directly. Only navigation choices
belong in links; inputs and keys remain in memory. History filters remain selected
when switching views within the session. A failed workspace download can be retried
with **Thử mở lại** while keeping other drafts. The logo returns home without clearing drafts;
**Đặt lại tất cả** clears drafts and returns to the chooser while keeping history.

Drafts, selected files, keys and results stay in memory. While any workspace has
content, the app requests the browser's standard warning before reload or leaving
the page. Cancel to keep working, or use **Đặt lại tất cả** to discard all drafts.
Copying or downloading a result does not save its input or keys. Browsers control
the warning text and may suppress it, especially on mobile; export work before
leaving. Drafts and private keys are never saved automatically.

## Local prerequisites

- Node.js 22 and npm
- Python 3.12 and [uv](https://docs.astral.sh/uv/)
- Docker only for testing the complete container locally

TypeScript stays on 6.0.x while `typescript-eslint` requires TypeScript <6.1.
Upgrade the compiler to 7.x only after the lint toolchain supports it.

Frontend:

```sh
cd frontend
npm ci
cp .env.example .env.local
npm run dev
```

Backend, in a second terminal:

```sh
cd backend
uv sync --locked
PUBLIC_MODE=true uv run uvicorn app.main:app --host 127.0.0.1 --port 8000
```

For frontend feature flags and the development API proxy, see [frontend configuration](frontend/.env.example). The release Docker image enables Hill, DES, RSA, and Diffie–Hellman.
If using the Docker backend instead of the standalone backend, set
`BACKEND_DEV_URL=http://127.0.0.1:18081` in `frontend/.env.local`.

To run the complete public container:

```sh
docker compose up --build -d --wait
docker compose ps
curl --fail http://127.0.0.1:18081/api/health
```

Then open http://127.0.0.1:18081. The local container runs the same public mode as
production: no server database, with history kept in the browser for one hour.
Use `APP_HTTP_PORT=18082 docker compose up --build -d --wait` to choose another
port. Local and production browser histories are separate.

To stop the local container, run `docker compose stop` from the repository root.
To include the current commit in `/api/release`, build with
`GIT_SHA=$(git rev-parse HEAD) docker compose up --build -d --wait`.

## Brand assets

The header logo is the React SVG component
[`CipherMark.tsx`](frontend/src/shared/components/CipherMark.tsx); its animation
is defined in [`styles.css`](frontend/src/app/styles.css). The browser tab uses
the static [`favicon.svg`](frontend/public/favicon.svg), declared in
[`index.html`](frontend/index.html). Vite copies that public asset into the build.

## Algorithm scopes and specifications

All algorithm scopes, frontend specifications, and reference demos are indexed in
[docs/scopes/README.md](docs/scopes/README.md).
The complete documentation index is [docs/README.md](docs/README.md).

## Checks

Run frontend checks from `frontend/`:

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

Run backend and release-tool checks from `backend/` after `uv sync --locked`:

```sh
uv run ruff check .
uv run pytest
python3 -m unittest discover -s ../deploy/tests -v
```

With the root Docker container running, run the public browser suite from `frontend/`:

```sh
npx playwright install chromium
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18081 npx playwright test --config playwright.public.config.ts
```

## Migration

Both original repositories were imported without squashing their Git histories. Existing uncommitted frontend work was copied into a separate migration commit; the original application code and private runtime data were preserved. The legacy repositories now contain pointers to this monorepo. Preserve original authors and license notices. Historical deployment recipes under `frontend/` refer to older VPS setups; use the root deployment guide for this release.

## Workspace links

The address bar follows the selected algorithm, Tools/History view, and RSA function
(encryption, integer signatures, or PEM signatures). Copy the current URL to share
that screen; browser Back/Forward restores these navigation choices. For example:

- `/?algorithm=vigenere`
- `/?algorithm=rsa&rsaTab=pem`
- `/?algorithm=caesar&view=history`

History links open the recipient's own browser history. They do not transfer records.
URLs never include input text, files, keys, or results. Reloading a workspace link
opens that screen with fresh drafts. Unavailable algorithms fall back to Caesar.
The privacy link `#chinh-sach-bao-mat` also works alongside these query parameters.
