# Liwa Pass

Vite + React + TypeScript visitor experience with a Supabase-backed configuration store, authentication, profile, check-ins, points wallet, and reward requests. Vercel can host the frontend; all application sections use the one project configured by `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.

## Supabase setup

1. Configure the Vite variables in local `.env.local` and in the deployment provider's environment settings. Use the Project URL and publishable key for the currently authorized project. Never put a service-role or secret key in frontend environment variables. `.env.example` shows the variable names; `vercel.env` is the local deployment-value file.
2. The active `liwapass` project already has its visitor and partner schemas. Do not reapply `schema.sql` or the legacy bootstrap `business-portal.sql` to it. `supabase/business-portal-compatibility.sql` is an additive proposal for the inspected schema; it is prepared for review only and has not been applied. It aliases the existing rewards, redemptions, check-ins and points ledger rather than creating a parallel system. Have the SQL reviewed before applying it.
3. Deploy/rebuild after changing environment variables. Vite embeds them at build time.
4. The current project has email sign-up enabled and email confirmation required. Visitors can create an account or sign in from the existing Profile page after the schema is installed.
5. To enable the admin editor, create/confirm the intended admin user in Supabase Auth, then set `is_admin: true` in that user's trusted `app_metadata` (for example, using the Supabase dashboard's server-side admin tools). Do not set this in user-editable metadata. Sign out and back in after changing the claim.

## Liwa AI

Liwa AI is available at `/liwa-ai` and is linked from the site footer. It requires an authenticated visitor account. Apply `supabase/liwa-ai.sql` to the current Supabase project to create the owner-scoped conversation and message tables; row-level security restricts each account to its own chats.

Set `GROQ_API_KEY` and `GROQ_MODEL` in Vercel's server environment. The default model is `openai/gpt-oss-120b`. `GROQ_API_KEY` must remain server-only (never use a `VITE_` prefix). The deployed Vercel function at `/api/chat` verifies the visitor session and streams Groq Chat Completions; the function uses the existing `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to verify the session and read published Liwa Pass listings. For local serverless testing, run with Vercel's development server rather than Vite alone, because Vite does not serve `/api` functions.

## Partner portal (`/business`)

The business portal is part of this app and shares its Supabase project, Vercel deployment, environment variables and login session. There is nothing separate to deploy or configure.

- **Routes:** `/business/login`, `/business/register`, `/business/onboarding`, `/business/dashboard`, `/business/checkins`, `/business/rewards`, `/business/redemptions`, `/business/profile`. It is lazy-loaded, so visitors never download it. The footer links to it, and the colours follow the theme chosen in Admin → Themes.
- **Database:** the active project has its existing partner tables and atomic `create_business(p_code, p_business, p_location)` RPC. The compatibility file prepares app-facing aliases and adapters; it is review-only and must be applied separately after approval. Do not apply the legacy bootstrap SQL to this existing project.
- **Onboarding partners:** Admin → *Partner businesses* creates one-time invitation codes (`LIWA-XXXX-XXXX`) and can suspend or reactivate a business. A partner enters the code at `/business/login`, registers, and completes onboarding. Only accounts that used an invitation can create a business.
- **Supabase Auth:** turn off *Confirm email* (Authentication → Providers → Email) so a new partner continues straight into onboarding. The visitor sign-up flow also works with confirmation off.
- **Visitor side:** the partner's QR opens `/scan?code=<token>` (the in-app scanner reads the same QR). The visitor confirms, and `record_business_check_in` awards the configured check-in points. Active partner rewards are listed on My Pass next to the site rewards; redeeming one uses `redeem_reward`, which checks stock and expiry. The partner confirms hand-over in *Redemptions*.
- A business account is an ordinary Supabase user, so the same email can also sign in to the visitor app.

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
src/pages/        public pages; src/pages/admin/ contains the admin editor (incl. Partners)
src/business/     partner portal (lazy-loaded at /business, own scoped business.css)
supabase/schema.sql  current-project database/storage setup and secure RPCs
supabase/business-portal-compatibility.sql  review-only aliases for the active database schema
vercel.env        current-project Vite environment values for deployment setup
```
