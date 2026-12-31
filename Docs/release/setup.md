# Set up RoamR

Two apps come out of `apps/mobile`: the real app and the demo. They share components, never data or routes.
`npm run check:isolation` fails if either build contains the other's content.

## Run everything locally

You need Node 22 or later, Docker and Chromium for Playwright. In `tests`, run
`npm ci` and `npx playwright install chromium`, or set
`ROAMR_CHROMIUM_EXECUTABLE` to your installed Chromium executable.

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

Project `roamr` (`izhvnotgntofxtspaptt`, Mumbai). It holds the waitlist and the
app schema, including the invite approval and moderation migration. The
corresponding files use the versions recorded in the hosted project. For later migrations:

```bash
npx supabase link --project-ref izhvnotgntofxtspaptt
npx supabase db push --dry-run                 # read the list before going on
npx supabase db push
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

Use a separate Vercel project for the authenticated web app, with root `apps/mobile`.
Set `ROAMR_VERCEL_MODE=app` on that project and set the public variables from
`apps/mobile/.env.example`. Keep the demo project in its default demo mode.
Both use `npm run build:vercel` and serve `dist`. The real export also remains in
`dist-app` locally for testing. Confirm the project's Build and Output settings
match the repository's `vercel.json`.

Verify a real email code, route search, an individual call and a crew call using
the hosted project. Set `ROAMR_WEB_APP_URL` on the marketing site after those
checks pass, then redeploy the site.

## Moderation

The moderation queue uses the signed-in account's verified email. Add the
owner-approved address through an authorized SQL editor after applying the
migrations. Keep the address out of client builds and public configuration.

```sql
insert into private.moderators (email) values ('<verified admin email>')
on conflict (email) do nothing;
```

After the owner signs in, open **You → Moderation** to review reports. Remove the
allowlist row when access should end. Reviewed reports follow the existing
report-retention policy.

## Phones

Voice, maps and push need a development build, not Expo Go.

```bash
npx eas-cli init                               # gives EAS_PROJECT_ID
npx eas-cli build --profile development --platform android
```

- **Push:** `EAS_PROJECT_ID`, a Firebase `google-services.json` (`GOOGLE_SERVICES_JSON` is its path) and an Apple push key.
- **Invite links that open the app:** host `/.well-known/assetlinks.json` and `/.well-known/apple-app-site-association` on the web app, with your signing details.
- **Google sign-in:** set it up in Supabase, then `EXPO_PUBLIC_GOOGLE_SIGN_IN=1`.
