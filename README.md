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

## Point at the backend

Set the API base URL so the app can fetch session data:

- Create a `.env` file in the project root (see `.env.example`).
- Set `VITE_API_BASE_URL` to your backend base URL **without** a trailing slash.

Example (backend on port 16767 with context path `/api/v1`):

```env
VITE_API_BASE_URL=http://localhost:16767
```

The app will call `GET {VITE_API_BASE_URL}/api/v1/public/checkout/sessions/:sessionId`.

If `VITE_API_BASE_URL` is unset or empty, the app uses the same origin (relative URLs).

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
