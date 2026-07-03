# Repository Guidelines

## Project Structure & Module Organization

This is a React 18 + Vite + TypeScript front-end prototype for a 110 alarm video linkage and evidence workflow. Application code lives in `src/`.

- `src/views/` contains top-level workbench screens such as `MapWorkbench.tsx` and `DemoWorkbench.tsx`.
- `src/components/` contains reusable UI and map panels.
- `src/stores/` holds Zustand state for alarm workflow and UI state.
- `src/mock/` contains all demo data. Do not connect real 110, carrier, phone-location, or video-platform data.
- `src/utils/` contains shared helpers for geography, formatting, and map overlay generation.
- `src/styles/` contains global and workbench CSS.
- `doc/` stores reference documents; `dist/` is Vite build output.

## Build, Test, and Development Commands

- `npm install` installs dependencies from `package-lock.json`.
- `npm run dev` starts the Vite dev server on port `5173`.
- `npm run build` runs TypeScript checks and emits production assets to `dist/`.
- `npm run preview` serves the production build locally.
- `npm run typecheck` runs TypeScript checks without emitting files.

Optional GIS configuration uses `.env` values: `VITE_AMAP_KEY` and `VITE_AMAP_SECURITY_CODE`. Without a key, the app should stay in Mock map mode.

## Coding Style & Naming Conventions

Use TypeScript, React function components, and the `@/` alias for imports from `src`. Match the current style: two-space indentation, single quotes, no semicolons, and concise component files. Name React components in `PascalCase`, hooks with `use` prefixes, stores as `*Store.ts`, and utilities with short lower-case names such as `geo.ts`.

Prefer Ant Design components and keep mock-data behavior explicit.

## Testing Guidelines

No test framework is currently configured. For now, run `npm run typecheck` and `npm run build` before submitting changes. When adding tests, colocate them near the implementation or under `src/__tests__/`, with names such as `geo.test.ts` or `AlarmControlPanel.test.tsx`.

## Commit & Pull Request Guidelines

Local Git history is unavailable in this checkout, so use clear Conventional Commit-style messages, for example `feat: add camera binding summary` or `fix: preserve mock map fallback`.

Pull requests should include a short description, screenshots for UI changes, manual verification steps, and notes about mock data or environment variable changes. Link related issues or product notes when available.

## Security & Compliance Notes

Keep all phone numbers and communication clues mocked and desensitized. Do not introduce real personal data, live video streams, production credentials, or code paths that bypass the simulated approval flow.
