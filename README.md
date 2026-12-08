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

Edit `src/data/quests.ts`. Quest #001 is a draft with a planned Noida location, approximate duration and indicative price. Confirm its date, location, price, inclusions, accessibility, safety details, and capacity before opening bookings. A confirmed quest can use the managed checkout below or an external HTTPS `bookingUrl`. Quest #001 also accepts `VITE_QUEST_001_BOOKING_URL` for an external booking page.

Set `location.city` for each quest. Add `location.market` when the city is part of a wider launch region and `location.venue` once a venue is ready to publish. The quest board can search all three fields.

To add a photo, place an optimized WebP in `public/`, then set the quest’s `coverImage` with its public path and descriptive alt text. Add `srcSet` when the cover is available in multiple sizes. Optional detail photos go in `gallery`.

## Managed guest checkout

1. Provision a PostgreSQL database and set `DATABASE_URL` on the server. Startup creates the tables in `server/schema.sql`. Keep production database credentials and payment keys out of all `VITE_` variables.
2. Deploy the built app with `npm run build` and `npm start`. The server serves both `dist/` and the API. Set `BOOKINGS_SITE_URL` to its public HTTPS origin. When the host requires listening on all interfaces, set `BOOKINGS_HOST=0.0.0.0` behind the host’s TLS proxy. Use `BOOKINGS_TRUST_PROXY=1` only when that trusted proxy is the sole direct caller. Vite’s development server forwards `/api` to the local Node process when you run both.
3. Set `BOOKINGS_MODE=test` on staging. Configure matching Razorpay test keys and a webhook sending `payment_link.paid`, `payment_link.expired`, `payment_link.cancelled`, and `refund.processed` to `/api/webhooks/razorpay`. Put its signing secret in `RAZORPAY_WEBHOOK_SECRET`. [Razorpay webhook guide](https://razorpay.com/docs/webhooks/validate-test/)
4. Configure `RESEND_API_KEY`, `BOOKINGS_EMAIL_FROM` from a verified sending domain, and `BOOKINGS_TEST_EMAIL` for the only permitted test recipient. Generate a random admin key of at least 32 characters and set `BOOKINGS_ADMIN_TOKEN`. Open `/admin/bookings` to view guest, payment, refund, and confirmation email status. The access key is held in memory by the page.
5. For a confirmed quest, configure its `location.venue`, `capacity`, `booking.pricePaise` (integer paise), and `booking.startsAt` (ISO date and time including an offset). Optionally set `booking.maxPerBooking`. Managed bookings use the server-side ticket price and each payment link expires after at most 15 minutes.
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
