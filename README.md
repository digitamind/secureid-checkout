# SecureID Checkout

Single-route SPA for the SecureID unified checkout flow. Built with Vite, React, and TypeScript.

## Run locally

```bash
yarn install
yarn dev
```

Or with npm:

```bash
npm install
npm run dev
```

The app will be available at `http://localhost:5173` (or the next free port).

## Configuration

### Docker / Kubernetes (runtime — no image rebuild)

The production image loads **`/config.json`** at startup from container environment variables:

| Env var | Purpose |
|---|---|
| `API_BASE_URL` | API origin (empty = same origin as the page) |
| `HOME_URL` | "Go home" link |
| `MERCHANT_REDIRECT_DELAY_MS` | Redirect countdown after success |
| `CYBERSOURCE_SCRIPT_URL` | Hosted payment script URL |

Change env and restart the pod/container — no rebuild required. **Do not put secrets** in these vars; they are public in the browser.

### Local dev (`yarn dev`)

Create a `.env` file (see `.env.example`). `VITE_*` vars are fallbacks when `/config.json` is absent:

- `VITE_API_BASE_URL` — empty uses same origin (Vite proxies `/api` to the backend)
- `DEV_ALLOWED_HOSTS` / `DEV_API_PROXY_TARGET` — Vite dev server only

## Route

- **`/checkout/:sessionId`** – Checkout page for the given session. Fetches session from the public API and displays amount, currency, and description.

## Structure

- `src/pages/` – CheckoutPage
- `src/components/` – SessionAmount, LoadingState, ErrorState
- `src/api/` – session API (fetchSession)
- `src/hooks/` – useCheckoutSession
- `src/types/` – CheckoutSession, CheckoutErrorResponse

## Tests

```bash
yarn test
# or
npm run test
```
