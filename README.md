# Delivery Invoice

## Phase 1 assumptions and scope

- One organization; no login, accounts, roles or multi-tenancy.
- MongoDB remains required. It has **not** been replaced with Lovable Cloud.
- This environment uses React 19, Vite, TanStack Start/Router, React Query, React Hook Form, Zod and Tailwind CSS. It cannot host an Express/Mongoose process. The frontend lives at the project root, not `/client`.
- This delivery is the Phase 1 **interface**, not a completed MERN backend. MongoDB connection, retry logs, database enforcement and durable saving require a separately hosted Express server. No Express server, Mongoose connection, seed or backup script has been supplied or verified.
- Later phases remain unavailable until `continue`. Dashboard metrics are empty, not fabricated.

## Included

- Dashboard at `/`, with no authentication.
- Desktop sidebar and mobile navigation.
- Business settings at `/settings`: name, logo, contacts, address, GSTIN, bank details, invoice prefix, default tax, currency, terms and footer.
- Live, unissued invoice preview, client validation, logo validation and discard action.
- External API adapter with timeout, response validation, pending/error states and React Query caching.
- Save is unavailable until an external API URL is configured. In-memory edits are not persisted on refresh. No localStorage substitute is used.

## Run and test

```sh
npm install
cp .env.example .env
npm run dev
```

Use the address printed by Vite; the hosted preview already runs on port 8080. No database is required to view the interface.

```sh
npm test -- src/test/app-routing.test.tsx src/features/settings/settings.test.ts
```

Manual checks: open `/`, visit Business settings, enter a business name, see it in the invoice preview, switch the four sections, upload a PNG/JPG under 2 MB, discard edits and open mobile navigation. Without a server, verify the warning and disabled Save actions. With a real server configured, save, reload `/settings` and confirm the profile reads back.

## Environment

`VITE_BILLING_API_URL` is an optional public base URL ending in `/api/v1`. Leave blank for the disconnected interface. Never put credentials or secrets in `VITE_` variables.

The separately hosted server must hold `MONGODB_URI`, origin allowlisting and security middleware in its own private environment. It must connect to MongoDB Atlas and enforce one settings document. These server requirements are not implemented here.

## External API contract

| Method | Path               | Result                                                                 |
| ------ | ------------------ | ---------------------------------------------------------------------- |
| GET    | `/api/v1/settings` | `{ success: true, data: <settings or null>, message?: string }`        |
| PUT    | `/api/v1/settings` | `{ success: true, data: <complete saved settings>, message?: string }` |

Failures should use a non-2xx status and `{ success: false, message: string, errors?: object }`. Payload fields are defined in `src/features/settings/settings.ts`. The server must independently validate all fields; client validation is not security. The current logo payload is a PNG/JPG data URL; the external API must support its size or replace it with an upload endpoint.

**Deployment caution:** A no-login settings API exposes business/bank information and allows edits to anyone who can reach it. CORS is not authentication. Put the financial workspace and API behind organization-level network protection, rather than exposing them publicly. Use an HTTPS API URL for a published app. Configure browser CORS for the frontend origin and rebuild after changing `VITE_` configuration.

## Structure

```text
src/
  components/layout/app-shell.tsx
  components/ui/
  features/settings/
    settings.ts          # Schema and external API adapter
    settings-form.tsx    # Form and live preview
    settings.test.ts
  routes/
    __root.tsx           # Shared shell and providers
    index.tsx            # Dashboard
    settings.tsx         # Settings and data loading
  styles.css             # Semantic design system
```

## Next gate

Phase 1 is incomplete until the separately hosted Express/Mongoose API is provided, configured and verified against MongoDB. Backend persistence has not been tested. Stop here; Phase 2 starts only after `continue`.
