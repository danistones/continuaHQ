# Continua landing page

Public design preview for Continua. It explains the product, shows a synthetic interactive preview, and keeps pilot inquiries on the page until a contact channel is approved.

Nothing here is a live integration, a customer claim, or a regulatory certification. Figures in the product view are synthetic. Missing figures are labeled unknown.

This app lives at `apps/landing`. The repository root only points at it.

## Design system

Ingot UI, **Axon**. Components live in `components/ingot/axon/`. Page chrome tokens live in `styles/ingot/axon.css` (catalog teal `#0f766e`, Geist). Widget interiors keep the colors from the Axon files, including blue `#1b8ce8`. `init_project` returned Loopo token CSS when asked for Axon, so that file was not installed.

The hero is a scripted demonstration with four roles. It does not call a model. Harbor College is illustrative. LBCC ADN is the intended first pilot, not a customer.

## Run locally

From the repository root:

```bash
npm install --prefix apps/landing
npm run dev
```

From this directory:

```bash
npm install
npm run dev
```

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Pilot inquiry

The form checks name, work email, institution, role, and an optional note on the server (`POST /api/pilot`). A valid inquiry returns `accepted: false`. It is not stored and not emailed. The page says **Not sent**.
