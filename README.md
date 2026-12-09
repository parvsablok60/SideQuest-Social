# Sidequest Socials

A static, mobile-first React site for an offline experiences brand launching in Delhi NCR. The app uses React Router, TypeScript, Vite, Tailwind CSS, Motion and Lucide.

## Run locally

Use Node.js 24 LTS.

```sh
npm ci
npm run dev
```

Copy `.env.example` to `.env.local` and fill in the values you have. Restart Vite after editing environment variables.

## Verify

```sh
npm run lint
npm run build
npm run test:booking
npx playwright install chromium
npm test
```

The booking tests run against an isolated PostgreSQL engine with mocked payment and email providers. The browser tests exercise the production frontend at widths from 320 to 3440 pixels. To use an installed Chromium-based browser, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to its executable path.

## Update the quest board

Edit `src/data/quests.ts` to update quest content. Quest #001 is planned for Noida at ₹1,299 per person. To schedule it, set `VITE_QUEST_001_VENUE`, `VITE_QUEST_001_STARTS_AT` (ISO date and time with an offset such as `+05:30`), and `VITE_QUEST_001_CAPACITY` (total seats). Supply the same values when building the site and running the booking server. A confirmed quest can use the managed checkout below or an external HTTPS `bookingUrl`. Quest #001 also accepts `VITE_QUEST_001_BOOKING_URL` for an external booking page.

Set `location.city` for each quest. Add `location.market` when the city is part of a wider launch region and `location.venue` once a venue is ready to publish. The quest board can search all three fields.

To add a photo, place an optimized WebP in `public/`, then set the quest’s `coverImage` with its public path and descriptive alt text. Add `srcSet` when the cover is available in multiple sizes. Optional detail photos go in `gallery`.

## Managed guest checkout

1. Provision a PostgreSQL database and set `DATABASE_URL` on the server. Startup creates the tables in `server/schema.sql`. Keep production database credentials and payment keys out of all `VITE_` variables.
2. Deploy the built app with `npm run build` and `npm start`. The server serves both `dist/` and the API. Set `BOOKINGS_SITE_URL` to its public HTTPS origin. When the host requires listening on all interfaces, set `BOOKINGS_HOST=0.0.0.0` behind the host’s TLS proxy. Use `BOOKINGS_TRUST_PROXY=1` only when that trusted proxy is the sole direct caller. Vite’s development server forwards `/api` to the local Node process when you run both.
3. Set `BOOKINGS_MODE=test` on staging. Configure matching Razorpay test keys and a webhook sending `payment_link.paid`, `payment_link.expired`, `payment_link.cancelled`, and `refund.processed` to `/api/webhooks/razorpay`. Put its signing secret in `RAZORPAY_WEBHOOK_SECRET`. [Razorpay webhook guide](https://razorpay.com/docs/webhooks/validate-test/)
4. Configure `RESEND_API_KEY`, `BOOKINGS_EMAIL_FROM` from a verified sending domain, and `BOOKINGS_TEST_EMAIL` for the only permitted test recipient. Generate a random admin key of at least 32 characters and set `BOOKINGS_ADMIN_TOKEN`. Open `/admin/bookings` to view guest details including city and phone number, payment records, refunds, and confirmation email status. The access key is held in memory by the page.
5. For a confirmed quest, configure its `location.venue`, `capacity`, `booking.pricePaise` (integer paise), and `booking.startsAt` (ISO date and time including an offset). Optionally set `booking.maxPerBooking`. The form adds the guest's own ticket to their companion count. The server calculates the booking total. Payment links expire 20 minutes after reservation, and new reservations close 20 minutes before the quest starts.
6. Verify payment success, abandoned checkout, the confirmation email, and refunds on staging. Before enabling live mode, publish the final policies and use matching live Razorpay keys and a live webhook secret. Keep `BOOKINGS_MODE` empty whenever checkout should be disabled.

Bookings with payment problems or late payments can be marked for review in the admin list. Investigate those in the Razorpay dashboard before allocating a seat or sending a ticket. Resend connection failures retry automatically within the provider’s idempotency window. The admin list flags confirmations that need follow-up.

## Artwork

The app uses proportional WebP crops from `sidequest_brand_reference.png` for the mascot and wordmark. The hero uses a still from `Animated Ghost Mascot Scrolling Phone Loop.gif`. The homepage uses a short walking animation from `Animated Ghost Backpacker Walk Cycle-6.gif`. The FAQ uses a looping WebP from `FAQ Reading Journey Animation.gif`. Both animations have reduced-motion stills. Run `node scripts/prepare-assets.mjs` to regenerate these assets. Replace derivatives in `public/` when the approved artwork changes and check their sizing in `src/components/Brand.tsx`.

## Before public launch

- Configure the production site origin in `.env.local`. The site uses `@sidequestafterhrs` and `letsdosidequest@gmail.com` by default. Set `VITE_INSTAGRAM_URL` or `VITE_CONTACT_EMAIL` to override them.
- Confirm Quest #001’s details and booking destination before changing its status.
- Approve and replace the draft Privacy Policy, Terms and Refund Policy in `src/pages/Info.tsx`. Update related FAQ answers in `src/data/faq.ts`.
- Swap in approved event photos when available. The updates section publishes information or links to Instagram once configured.

## Deploy

Run `npm ci` and `npm run build` with the production environment variables, then deploy `dist/` to your static host. Serve `index.html` for any route that does not map to a static file so deep links work. Netlify and Cloudflare Pages can use the included `_redirects` file. On other hosts, configure the equivalent SPA fallback. Verify the home page, a direct quest detail URL, and an unknown URL on the deployed site.

### Vercel frontend with managed checkout

1. Import the Git repository into Vercel with the Vite preset, Node.js 24, build command `npm run build`, and output directory `dist`. The included `vercel.json` handles direct links. Set `VITE_SITE_URL` to your public site origin and set the public `VITE_QUEST_001_*` event values when ready.
2. Run the booking server on a long-running Node.js host using `npm run build` and `npm start`. The booking server uses a background worker for payment reconciliation and email retries. Set `BOOKINGS_HOST=0.0.0.0` if the host requires it behind its TLS proxy. Set `BOOKINGS_SITE_URL` to the frontend's public HTTPS origin and use the same event values on both hosts. Keep PostgreSQL, Razorpay and Resend credentials on the booking host.
3. In `vercel.json`, insert the booking API rewrite at the top of `rewrites`, before the existing SPA fallback. Replace `https://booking.example.com` with your booking server's public HTTPS origin.

   ```json
   { "source": "/api/:path*", "destination": "https://booking.example.com/api/:path*" }
   ```

4. Configure the Razorpay webhook to send events directly to the booking server at `https://booking.example.com/api/webhooks/razorpay`. Deploy the frontend and test a group booking with `BOOKINGS_MODE=test`. Check that checkout opens, the return page confirms payment, and the confirmation email arrives. Check the saved phone number in `/admin/bookings`.
