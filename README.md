# Roamr 🗺️

> Travel Together.

A social travel app combining real-time navigation with community features.

## What is Roamr?
Roamr connects people who are moving through the same spaces at the same time.

**Two core modes:**
- **Solo mode** — see other travelers nearby on your route, connect with them
- **Group mode** — create a group, invite friends, track everyone live on a shared map

## Stack
- **Mobile:** Expo + React Native + NativeWind
- **Maps:** MapLibre GL + MapTiler
- **Backend:** Node.js + Express on AWS EC2
- **Database:** Supabase (PostgreSQL + PostGIS)
- **Chat:** MongoDB Atlas + Socket.IO
- **Geo queries:** Upstash Redis
- **Auth:** Supabase Auth + Google OAuth
- **Push:** Firebase FCM

## Project structure
```
roamr/
├── apps/
│   ├── mobile/          # Expo React Native app
│   └── website/         # Landing page (Next.js, Vercel)
├── server/              # Node.js backend (EC2)
├── packages/shared/     # Shared TypeScript types
├── supabase/migrations/ # SQL migration files
├── Designs/             # Screen designs (HTML)
└── Docs/                # Design briefs + brand tokens
```

## Status
🎨 Design phase — 9 screens in progress

## Private repo
This is a private repository. Do not share access without permission.
