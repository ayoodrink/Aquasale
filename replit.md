# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.
The main user-facing app is a React/Vite selling app at `/` with a shared Express API at `/api`.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Selling App

- **Artifact**: `artifacts/selling-app`
- **Brand**: JA
- **Purpose**: simple app-like storefront for clothing, perfumes, and watches, with cart checkout, seller dashboard, orders, and sales activity
- **Languages**: Arabic, French, English with RTL support for Arabic
- **Visual preference**: OfferUp-inspired marketplace layout with a light blue and white color scheme, simple and easy to use, mobile-app feel
- **Data model**: products, orders, and order items in PostgreSQL via Drizzle
- **API routes**: product CRUD, order create/list/detail/status update, dashboard summary, recent activity

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
