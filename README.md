# Liwa Pass

Vite + React + TypeScript. Multiple pages, 8 themes, Lenis smooth scroll, liquid metal / liquid glass buttons,
a morphing "island" navigation, and an **admin panel that controls everything**. Data lives in **Supabase**,
hosting is **Vercel**.

---

## Go live in 4 steps

### 1. Supabase (once)
1. Create a project at supabase.com.
2. **SQL Editor →** paste the whole of `supabase/schema.sql` and **Run**. It creates the settings table, the `site-assets` image bucket, the security rules *and* the admin login (username `admin liwa`).
3. **Authentication → Sign In / Providers →** switch **off** "Allow new users to sign up" (extra safety).
4. **Project Settings → API:** copy the **Project URL** and the **anon / publishable key**.

> `schema.sql` contains the admin password, so it is listed in `.gitignore` and won't be pushed to GitHub.

### 2. Fill in `vercel.env`
Put the URL and key from step 5 into the two lines of `vercel.env`.

### 3. Vercel
1. Push this folder to GitHub and **Import** it in Vercel (framework: Vite is auto-detected), or run `npx vercel`.
2. **Settings → Environment Variables → Import .env →** choose `vercel.env`. Select all environments, save.
3. **Deploy** (or **Redeploy**: the keys are baked in at build time, so adding them later needs a redeploy).

### 4. Sign in
Open `https://YOUR-SITE/admin`, sign in with username `admin liwa` + `liwaadmin@123`, then change the password under *Password*, edit, press **Publish changes**. Visitors see it on their next page load.

---

## Develop locally
```bash
npm install
cp .env.example .env.local     # add your Supabase values (optional)
npm run dev
```
With no Supabase values the site still works in **local mode**: the admin (starting password `admin123`) saves to your browser only.

## What the admin controls
Branding & logo · themes (8 built in + your own custom ones) · fonts & corners · smooth scroll · liquid metal / glass buttons ·
island position, look and behaviour · navigation · home page · producers, products, map pins · categories ·
highlights & About · all page text · points, rewards, printable QR codes · backup/restore.

## Good to know
- **Backups:** Admin → *Backup & publish* → download `site-config.json` before big changes.
- **Free Supabase projects pause after a week of no activity.** While paused the site falls back to each visitor's last-seen content (or the starter content). Opening the Supabase dashboard un-pauses it; Pro plans don't pause.
- **Forgot the admin password?** Supabase → Authentication → Users → `admin-liwa@example.com` → set a new password (recovery emails can't be delivered to that dummy address).
- The camera scanner needs HTTPS (Vercel provides it).
- Points and check-ins are stored on each visitor's device (demo-grade). Real points need accounts + server checks.
- The "ع" button flips the layout to right-to-left; the text itself is not translated.
- Link previews on social media read `index.html`, so edit its `<title>`/`<meta>` tags if you need exact previews.

## Layout
```
src/config/    types, default content (defaults.ts), themes, config store
src/lib/       supabase.ts (read / save / upload), auth.tsx, check-ins
src/pages/     public pages;  src/pages/admin/  admin pages
supabase/schema.sql   database + storage + security rules
vercel.env            the two variables to import into Vercel
```
