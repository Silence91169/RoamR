# Service decisions

Decided 27 December 2026 for the first release. The README's first plan was Express on EC2, MongoDB, Redis and Socket.IO. `server/` was empty, so nothing was replaced.

| Need | Choice | Why | What it costs us |
| --- | --- | --- | --- |
| Accounts, data, live updates | Supabase, in the existing `roamr` project | The waitlist is already there. Who may see what is decided next to the data, in one place. One system to run instead of five. | Rules live in SQL. Live updates pass through the database. |
| Voice | LiveKit | Open source, with maintained web and React Native clients. The same code runs on LiveKit Cloud or our own server. Its server holds the group call, so five phones each send once. | A second service and bill. Our own server cannot cancel a token early, see below. |
| Maps | MapLibre with OpenFreeMap | Free, no key, and MapLibre was already the plan. The style address is a setting, so MapTiler can replace it. | OpenFreeMap promises no uptime. |
| Place search, routes | openrouteservice, called by our server | Has cycling and walking as well as driving. The key stays on the server. | No motorbike profile, so motorbikes use car routes. No traffic. The free plan has a daily limit. |
| Push | Expo Push | One call reaches both Apple and Google. | Needs an Expo project. Ringing a locked iPhone like a phone call needs Apple's CallKit, which is not built. |

## How access works

- Apps read tables through row rules and cannot write to them. Every change goes through a database function that first checks who is asking.
- Exact positions sit where the API cannot reach. One function returns them, to approved crew on a running trip.
- Around Me stores a square about 2 km wide, never the point. The server uses your stored square, so nobody can search from somewhere they are not.
- Live updates say only "something changed", plus an id. The app then asks again and the rules are checked again.
- A call pass lasts five minutes and is given only to someone the database says is in that call. If a removed person reconnects with an old pass, LiveKit reports it and the server drops them again.

## Choices worth revisiting

- One crew chat and one live call per trip. Two people starting at once land in the same call.
- People who block each other can stay on the same trip. They stop seeing each other's messages and positions, but would still hear each other in the crew call.
- Trusted contacts must be connections who have RoamR. Texting someone without the app comes with real SOS.
