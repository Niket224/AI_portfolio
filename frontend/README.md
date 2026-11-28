# AI Portfolio Frontend

React, TypeScript, Vite, Tailwind CSS, and Lucide React frontend for Niket Kumar's portfolio.

## Local development

1. Install Node.js 20.19+ or 22.12+.
2. Run `npm install` in this directory.
3. Copy `.env.example` to `.env.local` and set `VITE_API_BASE_URL` if the FastAPI backend is not at `http://127.0.0.1:8000`.
4. Run `npm run dev`.

## Checks

- `npm run typecheck` runs the strict TypeScript project check.
- `npm run build` type-checks and builds the production bundle.

The development server proxies `/api/*` to the FastAPI URL in `VITE_API_BASE_URL`.
Copy `.env.example` to `.env.local` before starting Vite.

## Source structure

- `src/components/layout/` reusable page frame, header, footer, and theme control.
- `src/components/projects/` reusable featured project cards and detail disclosures.
- `src/components/sections/` reusable section headings and controls for portfolio sections.
- `src/features/chat/` Ask My AI chat experience.
- `src/sections/` top-level hero and portfolio sections.
- `src/hooks/` reusable React state and behavior.
- `src/services/` backend URL configuration and future API clients.
- `src/types/` shared application types and Vite environment typing.
- `src/data/` profile content kept separate from presentation.
- `src/assets/` local assets.
