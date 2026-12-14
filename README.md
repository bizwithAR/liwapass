# Liwa Pass

Vite + React + TypeScript visitor experience with a Supabase-backed configuration store, authentication, profile, check-ins, points wallet, and reward requests. Vercel can host the frontend; all application sections use the one project configured by `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.

## Set up the current Supabase project

1. Configure the Vite variables in local `.env.local` and in the deployment provider's environment settings. Use the Project URL and publishable key for the currently authorized project. Never put a service-role or secret key in frontend environment variables. `.env.example` shows the variable names; `vercel.env` is the local deployment-value file.
2. In that project's Supabase SQL Editor, apply `supabase/schema.sql` before allowing visitors to create accounts. It creates the app tables that were absent in the target project, row-level security policies, account profile initialization, the existing `site_config`/`site-assets` integrations, and server-side check-in/redemption functions. It does not create users, seed points, or migrate old-project records.
3. Deploy/rebuild after changing environment variables. Vite embeds them at build time.
4. The current project has email sign-up enabled and email confirmation required. Visitors can create an account or sign in from the existing Profile page after the schema is installed.
5. To enable the admin editor, create/confirm the intended admin user in Supabase Auth, then set `is_admin: true` in that user's trusted `app_metadata` (for example, using the Supabase dashboard's server-side admin tools). Do not set this in user-editable metadata. Sign out and back in after changing the claim.

## Develop locally

```bash
npm install
cp .env.example .env.local
# Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local
npm run dev
```

Without a configured Supabase project, visitor account actions are unavailable. The public site can still render its starter content in local mode.

## Data and security notes

- Private profiles, check-ins, point transactions, and reward redemptions are protected by row-level security and scoped to the authenticated owner.
- Check-in awards and reward redemptions run through database functions. The balance is calculated from transactions; there are no automatic starting credits or client-side point awards.
- Check-ins validate that a location is currently published and enforce the configured duplicate window. The existing static QR payload identifies a location but does not independently prove physical presence; use rotating or otherwise server-verifiable location tokens before tying points to high-value benefits.
- Reward redemption records a pending request. Real-world fulfilment is not configured by this application.
- Admin publishing requires a trusted `app_metadata.is_admin` claim. The publishable key is public by design; row-level security is the access boundary. Never ship the service-role key.
- Old-project sessions and visitor data are not migrated. This project contains no legacy-user migration path.
- The camera scanner needs HTTPS. Vercel provides HTTPS for deployed sites.

## Project layout

```text
src/config/       configuration types, defaults and store
src/lib/          single Supabase client, admin and visitor auth, visitor data and QR helpers
src/pages/        public pages; src/pages/admin/ contains the admin editor
supabase/schema.sql  current-project database/storage setup and secure RPCs
vercel.env        current-project Vite environment values for deployment setup
```
