# QueueIn — Smart Queue App for Fashion Retail

A working MVP: customers scan a QR code, pick Trial Room or Billing, and see a
live position / wait estimate with no app download. Staff get a real-time
dashboard to call the next customer, mark them served, and handle no-shows.

This is real, plain React + Supabase code — no AI-builder credits involved.
Once it's set up, hosting is free (Vercel free tier + Supabase free tier).

## What's included

- Customer flow: scan QR → choose queue → live position/status, no login (`/j/:storeId`)
- Staff flow: sign up, create a store, manage queues in real time (`/dashboard`)
- Printable QR poster page per store
- Live updates via Supabase Realtime (no manual refresh, on both sides)
- In-browser notification + sound when it's the customer's turn (works while
  their tab is open — true push-when-closed needs a service worker + a
  notification backend, intentionally left for a later version)
- Auto no-show after 5 minutes of being called and not served

## 1. Create a free Supabase project

1. Go to supabase.com and sign up (free).
2. Create a new project. Pick any region close to you and set a database password (save it somewhere).
3. Once it's ready, open **SQL Editor** in the left sidebar, paste the entire contents of `supabase/schema.sql` from this project, and run it. This creates the tables, security rules, and turns on realtime sync.
4. Go to **Project Settings > API**. You'll need two values from this page: the **Project URL** and the **anon public key**.

## 2. Configure the app

1. In this project folder, copy `.env.example` to a new file named `.env`.
2. Paste your Project URL and anon key into it:
   ```
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```

## 3. Run it locally (optional, needs Node.js installed)

```
npm install
npm run dev
```

Open the printed localhost URL. Sign up as a store, create a store, then open
the "QR poster" page to get the link customers scan.

If you don't have Node.js installed and don't want to install it, skip to
step 4 — Vercel will build the app for you.

## 4. Deploy for free (no local setup needed)

1. Create a free GitHub account if you don't have one, and make a new empty repository.
2. Upload this entire project folder to that repository (on the repo page, use "Add file > Upload files" and drag the whole folder in, or use `git push` if you're comfortable with Git). Do **not** upload your `.env` file — `.gitignore` already excludes it.
3. Go to vercel.com, sign up free, and click "Add New Project," then import the GitHub repo you just created.
4. Vercel will detect it as a Vite project automatically. Before deploying, open **Environment Variables** and add the same two values from your `.env` file (`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`).
5. Click Deploy. In about a minute you'll have a live URL like `queuein.vercel.app`.

## 5. Try it end to end

1. Visit your live URL, sign up as a store owner, and create a store (this auto-creates a Trial Room queue with 2 rooms and a Billing queue with 1 counter — adjust these in Settings any time).
2. Open the store's "QR poster" page on one device (this is what you'd print and put at the door).
3. On a second device (or another browser tab/incognito window), scan or open that QR link, join a queue, and watch the position update live as you call/serve them from the staff dashboard.

## Known MVP simplifications (intentional, not bugs)

- Customers aren't required to log in, so there's no account tying a person to their queue entry — anyone with the link could technically cancel someone else's "waiting" spot. Low-stakes annoyance, not a data leak; worth hardening later if it becomes a real chain with many strangers per store.
- Notifications fire while the customer's browser tab is open. If they fully close the tab, they won't get pinged — true closed-tab push notifications need a backend push service (e.g. web-push + a Supabase Edge Function), which is a good next step once the core flow is validated.
- Trial room wait time is shown as room occupancy + line position rather than a precise ETA, since try-on time varies too much to promise an exact number honestly.

## Natural next steps

- SMS fallback via Twilio for customers who close the tab
- Multi-store / multi-branch support for a chain under one login
- Analytics page (busiest hours, average wait trends over weeks)
- A geofence or in-store wifi check so people can only join while physically present
