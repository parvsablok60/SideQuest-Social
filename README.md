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
npx playwright install chromium
npm test
```

The tests exercise production preview at 360, 390, 430, 768, 1024 and 1440 pixels. To use an installed Chromium-based browser, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to its executable path.

## Update the quest board

Edit `src/data/quests.ts`. Quest #001 is a draft with a planned Noida location, approximate duration and indicative price. Before changing it to `confirmed`, supply the final date, location, price, inclusions, duration, accessibility and safety details, plus the venue directions and capacity where appropriate. Set `VITE_QUEST_001_BOOKING_URL` to the real HTTPS booking page. Each future quest can define its own `bookingUrl`. A quest offers a booking link only when confirmed and configured with a valid HTTPS URL.

Set `location.city` for each quest. Add `location.market` when the city is part of a wider launch region and `location.venue` once a venue is ready to publish. The quest board can search all three fields.

To add a photo, place an optimized WebP in `public/`, then set the quest’s `coverImage` with its public path and descriptive alt text. Use `caption` to label illustrative photography. Optional detail photos go in `gallery`. Quest #001 currently uses a labelled, AI-generated woodworking preview.

## Artwork

The app uses proportional WebP crops from `sidequest_brand_reference.png` for the mascot and wordmark. The hero uses a still from `Animated Ghost Mascot Scrolling Phone Loop.gif`. The homepage uses a short walking animation from `Animated Ghost Backpacker Walk Cycle-6.gif`. The FAQ uses a looping WebP from `FAQ Reading Journey Animation.gif`. Both animations have reduced-motion stills. Run `node scripts/prepare-assets.mjs` to regenerate these assets. Replace derivatives in `public/` when the approved artwork changes and check their sizing in `src/components/Brand.tsx`.

## Before public launch

- Configure the contact email and production site origin in `.env.local`. The site links to `@sidequestsocials.in` by default. Set `VITE_INSTAGRAM_URL` to override it.
- Confirm Quest #001’s details and booking destination before changing its status.
- Approve and replace the draft Privacy Policy, Terms and Refund Policy in `src/pages/Info.tsx`. Update related FAQ answers in `src/data/faq.ts`.
- Swap in approved event photos when available. The updates section publishes information or links to Instagram once configured.

## Deploy

Run `npm ci` and `npm run build` with the production environment variables, then deploy `dist/` to your static host. Serve `index.html` for any route that does not map to a static file so deep links work. Netlify and Cloudflare Pages can use the included `_redirects` file. On other hosts, configure the equivalent SPA fallback. Verify the home page, a direct quest detail URL, and an unknown URL on the deployed site.
