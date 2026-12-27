# Set up RoamR

Two apps come out of `apps/mobile`: the real app and the demo. They share components, never data or routes.
`npm run check:isolation` fails if either build contains the other's content.

## Run everything locally

You need Node 22, Docker and Chromium for Playwright.

```bash
npx supabase@latest start                      # from the repo root; applies supabase/migrations
psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -f tests/local-secrets.sql
cp supabase/.env.example supabase/functions/.env
cp apps/mobile/.env.example apps/mobile/.env.local   # paste the publishable key that `start` printed
```

For the tests, set these in `supabase/functions/.env`, then restart Supabase:

```
LIVEKIT_API_KEY=devkey
LIVEKIT_API_SECRET=devsecret-devsecret-devsecret-32chars
ORS_API_KEY=test
ORS_URL=http://host.docker.internal:8099
EXPO_PUSH_URL=http://host.docker.internal:8099/push
JOBS_SECRET=local-jobs-secret
```

Start LiveKit with the command at the top of `tests/livekit.yaml`. Sign-in codes arrive at http://127.0.0.1:54324.

```bash
cd tests && npm ci
npm run services &                             # stands in for map search, routes and push
npm run backend && npm run voice               # access rules and call states
cd ../apps/mobile && npm ci && npm run build:app
cd ../../tests && node serve.mjs ../apps/mobile/dist-app 8081 &
npm run app && npm run app:voice               # real accounts in a browser
```

The tests refuse to run against anything but this machine.

## Hosted database

Project `roamr` (`izhvnotgntofxtspaptt`, Mumbai). It holds the website's waitlist and, since 27 December 2026, all six
app migrations. Their file names carry the versions recorded there. For later migrations:

```bash
npx supabase link --project-ref izhvnotgntofxtspaptt
npx supabase db push --dry-run                 # read the list before going on
npx supabase db push
```

If it complains that migration `20261227071944` is missing here, that is the waitlist. It was applied from the
website branch, where the same file is numbered `20261227000000`. Once that branch is merged, tell Supabase they are the same:

```bash
npx supabase migration repair --status reverted 20261227071944
npx supabase migration repair --status applied 20261227000000
```

Then, in the Supabase dashboard:

1. **Authentication, URL configuration:** site URL is the web app's address. Allow `https://<app>/**` and `roamr://**`.
2. **Authentication, email templates:** paste `supabase/templates/code.html` into "Magic link" and "Confirm signup". Without this, people get a link instead of the code the app asks for. Code length 6, lifetime 600 seconds.
3. **Authentication, SMTP:** add a mail provider. The built-in one sends a few emails an hour, only to your own team.
4. **Authentication, sessions:** access token lifetime 900 seconds, so a deleted account loses access quickly.
5. **Vault:** add `jobs_url` = `https://izhvnotgntofxtspaptt.supabase.co/functions/v1/jobs`, and `jobs_secret` = a long random value.

## Server functions

```bash
npx supabase secrets set --env-file <your file>   # names below
npx supabase functions deploy geo voice
npx supabase functions deploy voice-webhook jobs --no-verify-jwt
```

`voice-webhook` checks LiveKit's signature and `jobs` checks the shared secret, so neither takes a user token.

| Name | For | Without it |
| --- | --- | --- |
| `ORS_API_KEY` | openrouteservice place search and routes | Trips cannot get places, so none can be published |
| `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | Calls | Calls ring but say voice is not set up |
| `JOBS_SECRET` | Same value as Vault's `jobs_secret` | No push, and removed people are dropped only by their own app |
| `EXPO_ACCESS_TOKEN` | Only with enhanced push security | |

In LiveKit Cloud, add the webhook `https://izhvnotgntofxtspaptt.supabase.co/functions/v1/voice-webhook`.

## Web app

Make a second Vercel project next to the demo's. Root `apps/mobile`, build `npm run build:app`, output `dist-app`.
Do not reuse the demo's project: its `vercel.json` builds the demo. Set the `EXPO_PUBLIC_` variables from
`apps/mobile/.env.example`. They are public. The build adds its own security headers from `vercel.app.json`.

## Phones

Voice, maps and push need a development build, not Expo Go.

```bash
npx eas-cli init                               # gives EAS_PROJECT_ID
npx eas-cli build --profile development --platform android
```

- **Push:** `EAS_PROJECT_ID`, a Firebase `google-services.json` (`GOOGLE_SERVICES_JSON` is its path) and an Apple push key.
- **Invite links that open the app:** host `/.well-known/assetlinks.json` and `/.well-known/apple-app-site-association` on the web app, with your signing details.
- **Google sign-in:** set it up in Supabase, then `EXPO_PUBLIC_GOOGLE_SIGN_IN=1`.
