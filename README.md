# Taka Ledger — Cash Flow Forecast

A personal cash-flow forecast in Bangladeshi taka (BDT). Add expected inflows
and outflows, filter by **From date** and **To date**, and follow a
statement-style schedule with a projected running balance persisted in
**Supabase PostgreSQL** via **Prisma**.

This is a layered rewrite of the original single-file `index.html` using
Next.js, React Query, Prisma, Supabase, and Tailwind CSS. The original file is
preserved at [`legacy/index.html`](legacy/index.html) for reference.

## Tech stack

| Concern      | Choice                                            |
| ------------ | ------------------------------------------------- |
| Framework    | Next.js 16 (App Router, Turbopack)                |
| UI runtime   | React 19                                          |
| Database     | Supabase PostgreSQL                               |
| ORM          | Prisma 7 (`@prisma/adapter-pg` + `pg`)            |
| Supabase SDK | `@supabase/supabase-js` + `@supabase/ssr`         |
| Server state | TanStack React Query 5                            |
| Styling      | Tailwind CSS 4                                    |
| Language     | TypeScript 5 (strict)                             |
| Exports      | SheetJS (`xlsx`), jsPDF + AutoTable               |

## Environment setup

Copy `.env.example` to `.env` and fill in your Supabase project values:

```env
# Project Settings -> API Keys
NEXT_PUBLIC_SUPABASE_URL="https://<your-project-ref>.supabase.co"
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="sb_publishable_..."

# Connect -> Connection String (copy exact host and username from Supabase Dashboard)
# Transaction pooler (port 6543, IPv4) used by Prisma Client at runtime
DATABASE_URL="postgresql://postgres.<your-project-ref>:<password>@aws-<index>-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true"
# Session pooler (port 5432, IPv4) used by Prisma CLI migrations on IPv4 networks
# (Direct connection `db.<your-project-ref>.supabase.co:5432` is IPv6-only unless the IPv4 add-on is enabled)
DIRECT_URL="postgresql://postgres.<your-project-ref>:<password>@aws-<index>-<region>.pooler.supabase.com:5432/postgres"
```

## Database setup

Apply the initial migration (creates `forecast_entries` and `descriptions` with
`numeric(14, 2)` money columns, `date` columns, composite date-range index, and
RLS locking down direct public Data API access):

```bash
npm run db:generate   # generate Prisma Client into src/generated/prisma
npm run db:deploy     # apply prisma/migrations to Supabase via DIRECT_URL
```

Alternatively, you can run `prisma/migrations/20261211000000_init/migration.sql`
directly in the Supabase Dashboard SQL Editor.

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

```
prisma/
├── schema.prisma                   # PostgreSQL models & indexes
└── migrations/
    └── 20261211000000_init/
        └── migration.sql           # Tables, constraints, index, RLS lockdown
prisma.config.ts                    # Prisma 7 CLI config (uses DIRECT_URL)

src/
├── app/
│   ├── api/
│   │   ├── entries/
│   │   │   ├── route.ts            # GET (with ?from=&to= + opening balance), POST
│   │   │   └── [id]/route.ts       # PATCH, DELETE
│   │   └── descriptions/
│   │       └── route.ts            # GET, POST
│   ├── layout.tsx
│   ├── page.tsx
│   ├── providers.tsx
│   └── globals.css
│
├── components/
│   ├── ui/                         # reusable UI primitives
│   └── cashflow/                   # AppHeader (From/To date filter), Summary, Form, Schedule, Export
│
├── hooks/                          # React Query hooks & forecast view derivation
├── services/                       # HTTP client services & file exports (CSV/XLSX/PDF)
├── lib/
│   ├── prisma.ts                   # Singleton Prisma 7 + @prisma/adapter-pg pool
│   ├── supabase/                   # @supabase/ssr browser & server client helpers
│   ├── calculations.ts             # Running balance, date-range filtering, grouping
│   ├── validation.ts               # Server-side input validation & error mapping
│   ├── date.ts                     # Calendar-date helpers (YYYY-MM-DD <-> UTC Date)
│   └── format.ts                   # BDT currency & number formatting
└── types/
    └── index.ts
```

## Features

- Statement-style forecast schedule with projected running balance.
- **From date** and **To date** filtering (both optional, inclusive) with
  opening balance ("Balance brought forward") calculated from entries strictly
  before `From date`.
- Forecast summary: total movement, inflows, outflows, and net position.
- Summary grouped by description.
- Create, edit, and two-step delete of entries persisted in Supabase PostgreSQL.
- Add multiple dates for the same entry atomically in a single transaction.
- Reusable description suggestions retained across deletions.
- Export filtered schedule to Excel (`.xlsx`), PDF, and CSV.
- Import entries in bulk from CSV, JSON, and Excel (`.xlsx`, `.xls`) files.
