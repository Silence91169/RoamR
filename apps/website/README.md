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

The only picture is the relief map in `public/assets`, in a desktop and a phone
size. `Designs/website-map` has the scripts that draw it, and `lib/route.ts`,
from OpenStreetMap roads and Terrain Tiles heights. Keep the credits in the
footer. The site's earlier artwork is in `Designs/website-originals`.
