# HIVE — hive-app.org

Volunteer management for organizations: events with GPS check-in, verified hours, roles and an audit log. Next.js 13.5 (app router), TypeScript, Tailwind, framer-motion, Supabase (Postgres + Auth). Partner of Key Club; 400+ volunteers.

Deployed on Vercel as project `hive-website-final` (team `jaygatsby988s-projects`) from the `main` branch of `jayGatsby988/Hive-Website-final`; `hive-app.org` points at it. Pushing to `main` deploys.

## Run it

```bash
npm install
cp .env.local.example .env.local   # then fill in the two Supabase values
npm run dev                        # http://localhost:3000
npm run typecheck                  # tsc --noEmit
npm run build
```

`.env.local` needs `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (both are public, the same values the browser receives). Production keeps them in Vercel.

**If sign-in fails with "Failed to fetch"**, the Supabase project is paused (free-tier projects pause after a week without traffic and their hostname stops resolving). Restore it from the Supabase dashboard; nothing in the code needs to change.

## Where things are

| Area | Files |
|---|---|
| Design system | `app/globals.css` (tokens: paper / ink / honey, `.display`, `.label-mono`, `.surface`), `tailwind.config.ts`, fonts in `app/layout.tsx` (Fraunces, Manrope, JetBrains Mono) |
| Shared UI | `components/common/*` (HiveButton, HiveInput, HiveCard, HiveModal), `components/dashboard/*` (StatCard, EventCard) |
| App shell | `components/layout/DashboardLayout.tsx` (+ `Sidebar`, `Header`). Every signed-in page renders inside it; organization pages get it from `app/organizations/[id]/layout.tsx` |
| Marketing + legal | `app/page.tsx`, `components/marketing/*`, `app/terms`, `app/privacy` |
| Auth | `app/login`, `app/signup`, `app/forgot-password` (reset link lands on `/settings?reset=1`), `contexts/AuthContext.tsx` |
| Data | `lib/services.ts` (all Supabase queries), `lib/types.ts`, `lib/permissions.ts`, `contexts/OrganizationContext.tsx` |
| Dashboards | `app/dashboard/user`, `app/dashboard/admin`, `app/super-admin` |
| Organization pages | `app/organizations/[id]/*` (overview, events, members, settings, stats, analytics, hours, tasks, resources, my-roles) |

The old top-level `/events`, `/event`, `/hours`, `/members`, `/organization`, `/resources` and `/tasks` pages depended on an external API that was never deployed; they now redirect into the organization pages. The `*.sql` and `*.md` files in the root are the history of the database setup, kept for reference.

## Design rules

Warm paper background, black ink, one honey accent. Editorial display type for headings, small monospaced labels for metadata, hairline borders. No gradients, glass, glows or placeholder numbers: every figure on screen comes from the database or is an honest empty state.
