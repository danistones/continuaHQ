# ContinuaHQ

Continua connects nursing applicants and college admissions teams. This repository serves the institution-facing landing page and an interactive demo with fictional records.

## Local development

Use Node 24. Run `npm ci`, then `npm run dev`. Open [localhost:3000](http://localhost:3000) or [the interactive demo](http://localhost:3000/demo). View [demo scenarios and component provenance](DEMO.md).

The marketing site needs no credentials. Its only call to action opens the demo. Role switching, file uploads and admission decisions in the demo are simulations. Do not enter real student records.

## Release

Run `npm run check`, `npm test` and `npm run build`. Run `npm run preview` to check the compiled site at [localhost:4173](http://localhost:4173). The Vercel project is `continuahq` in the Continua HQ team. Build from the repository root and serve `dist`.

Keep the original `continua-agents` project online. The rewrites in `vercel.json` preserve the existing ADN directory, college pages, map, supporting API and Next.js assets. Check those paths on the deployment before switching the apex domain. Roll back by pointing the domain to the previously verified project deployment if necessary.
