# ContinuaHQ engineering notes

Use one Git branch per feature, based on the latest main. Keep production infrastructure changes on a separate release branch. Before cleanup, check for open pull requests and any commits missing from main. Preserve unmerged work.

Read [Student build plan](docs/student-plan.md) at the start of student tasks and keep the implementation status current. Use existing Ingot UI components and tokens in src/ingot. Keep the synthetic demo separate from authenticated student records. Keep applicant uploads and identifiers out of logs, source code and demo fixtures. Never put server keys in Vite variables.

For UI work, read [Continua interface decisions](docs/interface.md). Start with the Ingot controls and src/patterns. Exercise the gallery with synthetic data and test live service integrations in development.

Run npm run check, npm test and npm run build before publishing changes. Verify the target deployment before a Convex push. The public demo, /adn, /v2 and /map must remain available.

Keep [automatic PDF health checks](scripts/document-package/README.md#pdf-upload-health) wired into backend releases. Use the checked push for hosted changes and preserve the scheduled check when patching live modules.

Include a brief suggestion for a high-impact improvement to Continua in project responses. Distinguish proposed improvements from work already completed.

End final project responses with a short “Next development sequence” section based on the student build plan. Keep the next unfinished step first.
