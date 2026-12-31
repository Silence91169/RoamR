# RoamR first release checklist

31 December 2026. **Verified** means a test did it with real test accounts, on the local copy of the backend.
**Built** means written, not tried where it matters. **Blocked** names what is missing.

The hosted database and the four Edge Functions are deployed. The public demo
works without an account. Public sign-in, routing, hosted voice and the
authenticated Vercel project still need a hosted smoke test before the launch
link is enabled.

| Area | State | Checked by, or missing |
| --- | --- | --- |
| Demo opens without an account and stays separate from the app | Verified | `npm run check:isolation`; no requests leave the demo |
| Sign in with an emailed code | Verified | `app-plan`. Hosted: blocked on a mail provider |
| Sign in with Google | Blocked | Google OAuth client |
| Plan a trip: two stops, reorder, date and time zone, draft, publish, reload, open by link | Verified | `app-plan` |
| Two devices editing one trip | Verified | `app-plan`: the second is told, nothing is lost |
| Real place search and routes | Blocked | openrouteservice key. Tests use a stand-in |
| Invite-only trips never appear in Find | Verified | `backend`, `app-crew` |
| Request, approve, then see the meetup; RSVP | Verified | `backend`, `app-crew` |
| Discoverable invite links also require approval | Verified | `backend`; migration applied to hosted Supabase |
| Trip budget, expenses and crew splits | Verified locally | `backend`, `app-spending`; hosted migration pending |
| Expired and revoked invites say why | Verified | `backend`; revoked also in `app-plan` |
| Crew and direct chat, trip and place cards, mute, unread | Verified | `backend`, `app-plan`, `app-access` |
| Exact position: opt in, crew only, server stops it on stop, removal and trip end | Verified | `backend`, `app-crew` |
| Around Me: off by default, area only, says why someone is shown | Verified | `backend`, `app-crew` |
| Position age and stale or offline state | Verified | `backend` |
| Map pictures, light and dark, with credits | Verified | Seen in Chromium with OpenFreeMap |
| One-to-one call: ring, answer, decline, missed, mute, end, microphone refused | Verified | `voice`, `app-voice` |
| Blocked and unconnected people cannot call | Verified | `voice`, `app-crew` |
| Five people in a crew call: late join, open the map, leave, lose the network and return | Verified | `app-voice`, five browsers with sound measured both ways |
| Removed from the trip: out of the call at once, no way back | Verified | `voice`, `app-voice` |
| Hosted calls | Blocked | LiveKit Cloud project and its three secrets |
| Locked screen, Bluetooth, changing networks on phones | Built | Physical phones. See `devices.md` |
| Notifications inside the app, and switching kinds off | Verified | `backend`, `app-access` |
| Push to phones | Blocked | Expo project, Firebase file, Apple push key. The sending job is tested against a stand-in |
| Ringing like a phone call when the app is closed | Not built | Needs CallKit and Android's equivalent |
| Offline: open a trip, save and message, nothing sent twice | Verified | `app-plan` |
| Arrival check-in reaches only the people chosen; history | Verified | `app-crew` |
| Practice SOS contacts nobody | Verified | `app-crew`: no network request is made |
| Real SOS | Later milestone | Not in this release, and the app says so |
| Keyboard, focus, contrast, 320 px, light and dark | Verified | `app-access`, 16 screens |
| Screen readers | Built | Try VoiceOver and TalkBack |
| Delete account | Verified | `backend` |
| Automatic clean-up of old data | Built | Runs every minute locally. No test waits for the limits |
| Moderation | Verified locally | Verified allowlist, list and review. The selected hosted address still needs email verification |
| Android app | Built | A release build for 64-bit phones succeeds and asks for the microphone, location and notifications. Nobody has installed it on a phone |
| iPhone app | Built | The native project generates. Needs a Mac or EAS, and an Apple account |
| Hosted database | Verified | Applied on 27 December 2026. Tables, rules, functions and grants match the tested local copy, and the waitlist kept its row |
| Hosted server functions | Deployed | Routing, LiveKit and scheduled job configuration still need production verification |
| Hosted web app | Blocked | Sign-in email, the place search key and a separate Vercel project |

## Before opening to the public

1. Work through every Blocked row.
2. Do the phone checks in `devices.md`.
3. Have the privacy text checked against `privacy-and-retention.md`.
4. Decide who reads reports, and how often.
