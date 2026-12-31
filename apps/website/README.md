# Roamr website

The landing page, built with Next.js 15, React 19 and Tailwind CSS 4.

```bash
npm install
npm run dev    # http://localhost:3000
npm run lint
npm run build
```

## Hosting

Vercel project `roam-r` builds this folder. Pushes to `main` go to
production; other branches get a preview.

Leave `ROAMR_WEB_APP_URL` unset while the public beta is pending. The page
shows a Coming soon message beside the live demo. Set it to the verified HTTPS
address after public sign-in, routing and voice have passed a hosted smoke test.

## Waitlist

Emails go to the `waitlist` table created by
`supabase/migrations/20261227000000_waitlist.sql`. Set both variables in Vercel
and redeploy, because the page is built statically:

| Variable | Value |
| --- | --- |
| `SUPABASE_URL` | Project URL |
| `SUPABASE_PUBLISHABLE_KEY` | Publishable key (`sb_publishable_…`), never the secret key |

Without them the page says that sign-ups open soon and shows no form.
The key can only add rows. Read the list in the Supabase dashboard.

## Images

`demo-home.webp` and `demo-map.webp` are screenshots of the demo build of
`apps/mobile` at 390x844, 2x. Retake them when those screens change. The demo's
address is in `lib/demo.ts`, and the planned scope in
`components/landing/FirstRelease.tsx`; keep it to what the app really does.

The relief map comes in a desktop and a phone size. `Designs/website-map` has the scripts that draw it, and `lib/route.ts`,
from OpenStreetMap roads and Terrain Tiles heights. Keep the credits in the
footer. The site's earlier artwork is in `Designs/website-originals`.

The four road photos are from Wikimedia Commons under CC BY-SA. Their authors,
licences and source pages are in `components/landing/RoadPhotos.tsx`; keep the
credit under each photo.
