# Taka Ledger — Cash Flow Forecast

A personal cash-flow forecast in Bangladeshi taka (BDT). Add expected inflows
and outflows, then follow a statement-style schedule with a projected running
balance. Data stays in the browser.

This is a layered rewrite of the original single-file `index.html` using
Next.js, React Query, and Tailwind CSS. The original file is preserved at
[`legacy/index.html`](legacy/index.html) for reference.

## Tech stack

| Concern      | Choice                                  |
| ------------ | --------------------------------------- |
| Framework    | Next.js 16 (App Router, Turbopack)      |
| UI runtime   | React 19                                |
| Server state | TanStack React Query 5                  |
| Styling      | Tailwind CSS 4                          |
| Language     | TypeScript 5 (strict)                   |
| Exports      | SheetJS (`xlsx`), jsPDF + AutoTable     |

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm run start      # serve the production build
npm run lint
npm run typecheck
```

## Architecture

The app is split into clear layers, with each layer only depending on the one
below it:

```
src/
├── app/                 # Next.js App Router entry points
│   ├── layout.tsx       # root layout + metadata
│   ├── page.tsx         # renders the feature shell
│   ├── providers.tsx    # React Query provider
│   ├── globals.css      # Tailwind import + brand theme
│   └── icon.svg
│
├── components/
│   ├── ui/              # generic, reusable primitives
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── field.tsx
│   │   ├── icons.tsx
│   │   ├── input.tsx
│   │   ├── section.tsx
│   │   ├── select.tsx
│   │   └── table.tsx
│   └── cashflow/        # feature UI composed from primitives
│       ├── cash-flow-app.tsx
│       ├── app-header.tsx
│       ├── summary-cards.tsx
│       ├── summary-by-description.tsx
│       ├── entry-form.tsx
│       ├── forecast-schedule.tsx
│       └── export-menu.tsx
│
├── hooks/               # React Query + derived state
│   ├── use-entries.ts   # list, save, delete mutations
│   ├── use-descriptions.ts
│   ├── use-forecast.ts  # entries -> forecast view model
│   ├── use-export.ts
│   └── use-storage-sync.ts
│
├── services/            # side effects / persistence / file exports
│   ├── storage.ts       # SSR-safe localStorage adapter
│   ├── entries.service.ts
│   ├── descriptions.service.ts
│   └── export.service.ts
│
├── lib/                 # pure utilities
│   ├── calculations.ts  # running balance, totals, grouping
│   ├── date.ts
│   ├── format.ts
│   ├── query-client.ts
│   ├── query-keys.ts
│   └── cn.ts
│
└── types/               # shared TypeScript models
    └── index.ts
```

### Data flow

```
UI component
  └─ hook (useForecast / useSaveEntry / useExport)
       └─ service (localStorage or export file)
            └─ lib (pure calculations & formatting)
```

- **Services** are the only place that touch `localStorage` or browser file
  APIs. They return promises so they can later be swapped for an HTTP client.
- **Hooks** own React Query caching, invalidation, and derived view models.
  Mutations invalidate the relevant query keys after writing.
- **UI components** are presentational and receive data/handlers as props.
- **`lib/calculations.ts`** is a pure function so the statement math is easy to
  test and reason about.

## Persistence and compatibility

Entries are stored under the existing keys so previously saved data continues
to work:

- `taka-ledger-v1` — entries
- `taka-ledger-desc-v1` — reusable description suggestions

`entries.service.ts` normalizes legacy records (`type: "c" | "d"`, numeric IDs,
missing `createdAt`) into the current `ForecastEntry` shape on read. Open tabs
stay in sync through the `storage` event (`use-storage-sync.ts`).

Because data lives in `localStorage`, there is no server component or database.
Queries run on the client only; `storage.ts` guards against rendering on the
server.

## Features

- Statement-style forecast schedule with projected running balance.
- Opening balance ("balance brought forward") when filtering by month.
- Forecast summary: movement, inflows, outflows, and net position.
- Summary grouped by description.
- Create, edit, and two-step delete of entries.
- Add multiple dates for the same entry at once.
- Description suggestions retained across deletions.
- Export to Excel (`.xlsx`), PDF, and CSV.

## Notes

- The project uses Tailwind CSS v4 (`@import "tailwindcss"` and `@theme` in
  `globals.css`), so there is no `tailwind.config.js`.
- Exports are loaded dynamically (`import("xlsx")`, `import("jspdf")`) so the
  heavy libraries are only fetched when the user exports a file.
