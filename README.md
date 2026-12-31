# Roamr 🗺️

> Travel Together.

A social travel app combining real-time navigation with community features.

## What is Roamr?
Roamr connects people who are moving through the same spaces at the same time.

**Two core modes:**
- **Solo mode** — see other travelers nearby on your route, connect with them
- **Group mode** — create a group, invite friends, track everyone live on a shared map

## Stack
- **App:** Expo and React Native, for the web, Android and iPhone
- **Accounts, data and live updates:** Supabase
- **Voice:** LiveKit
- **Maps:** MapLibre with OpenFreeMap; places and routes from openrouteservice

Why these: [Docs/release/decisions.md](Docs/release/decisions.md)

## Project structure
```
roamr/
├── apps/
│   ├── mobile/     # The app, and the demo that runs without an account
│   └── website/    # Landing page
├── supabase/       # Database migrations and server functions
├── tests/          # Access rules, calls and the app itself, with real accounts
├── Designs/        # Sources for the website map and pictures
└── Docs/           # Design briefs, and release/ for setup and status
```

Start with [Docs/release/setup.md](Docs/release/setup.md). What works and what is missing: [Docs/release/checklist.md](Docs/release/checklist.md).

## Configuration

Keep production credentials in the hosting dashboards. The repository contains
example environment files and disposable local test settings.
