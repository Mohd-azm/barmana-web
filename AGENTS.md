<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Barmana project conventions

- Read `docs/design-system.md` before changing UI. Keep the existing shared components and the tokens in `src/styles/tokens.css` as the source of truth for future pages.
- All interface text is Persian, the document is RTL, and the font is locally hosted Vazirmatn. Use the shared `BrandLogo`, `Button`, `SiteHeader` and `SiteFooter`.
- Keep company content in `src/content/site.ts`. Never invent metrics, contact details, client projects or testimonials. Portfolio projects and testimonials need explicit publication approval.
- Contact forms use server validation and authenticated SMTP in `src/server/contact/`. Keep sender and recipient under server control, protect credentials, and report success only after SMTP acceptance. Do not add database storage or an admin panel without a new request.
- Keep this task local. Do not deploy, push, or add other complete pages unless separately requested.
- Validate changes with `npm run typecheck`, `npm run lint`, `npm run build` and the relevant Playwright tests. Run the full responsive suite after layout changes and inspect its screenshots; checking document overflow alone does not catch visual overlap.
- Measure performance against a production build using `npm run test:performance`. Do not claim field INP from a Lighthouse lab run.
