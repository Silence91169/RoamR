# Roamr — Master Design Brief
> Paste this entire file at the start of every Claude Design session.

---

## What is Roamr?
A social travel app that combines real-time navigation with community features.
Unlike Google Maps (solo navigation), Roamr is built around the *social layer* of travel —
connecting people who are moving through the same spaces at the same time.

**Platform:** iOS + Android (React Native / Expo)
**Current design target:** Android first

---

## Two core modes
- **Solo mode** — see other travelers nearby on your route, connect with them
- **Group mode** — create a group, invite friends, track everyone live on a shared map

---

## Brand pillars (in order of priority)
1. Adventure & exploration
2. Safety & trust
3. Community & connection

---

## Mascot
**Name:** Roamy
**Shape:** A friendly map pin with a face — compass rose soul
**Moods available (SVGs in Logo/Moods/):**
- Mood Normal Image.svg
- Happy Mood.svg
- Mood SOS.svg
- Mood Group Image.svg
- Mood Offline.svg

Use Roamy on: Splash, Onboarding, empty states, SOS screen, loading states.

---

## Color System

| Name         | Hex       | Usage                                      |
|--------------|-----------|--------------------------------------------|
| Deep Night   | #0F1923   | Primary background (dark mode), map base   |
| Roamr Blue   | #1DBEFC   | Brand accent, user dots, links, highlights |
| Trail Orange | #FF6B35   | SOS button, primary CTAs, danger states    |
| Path Green   | #1D9E75   | Route lines, success states, online dot    |
| Mist White   | #F0F8FF   | Light mode background, cards               |
| Dusk Purple  | #534AB7   | Groups feature, secondary accents          |
| Smoke Gray   | #888780   | Offline state, disabled, secondary text    |

---

## Theme
- **Both light and dark mode required for every screen**
- Dark mode uses Deep Night (#0F1923) as base
- Light mode uses Mist White (#F0F8FF) as base
- Map screen is always dark (MapLibre dark theme)
- All other screens: follow system preference

---

## Typography
- **Font:** System font (San Francisco on iOS, Roboto on Android) — do not use custom fonts
- Display / Wordmark: 36px · weight 700 · letter-spacing -1
- Screen headers: 22px · weight 500
- Body: 16px · weight 400 · line-height 1.7
- Labels / captions: 12px · weight 400 · letter-spacing 1.5px
- All caps only for: labels, status badges, tagline

---

## Tagline
**Primary:** TRAVEL TOGETHER.
**Alternate 1:** MOVE AS ONE.
**Alternate 2:** YOUR CREW. YOUR ROUTE.

---

## Spacing & layout (React Native / NativeWind ready)
- Screen horizontal padding: 20px
- Card border radius: 12px
- Button border radius: 100px (pill shape)
- Bottom tab bar height: 64px
- Status bar: respect safe area insets
- Touch targets: minimum 44x44px

---

## Component conventions
- **Primary button:** Trail Orange (#FF6B35) bg · white text · pill shape · 52px height
- **Secondary button:** Roamr Blue (#1DBEFC) outline · transparent bg
- **SOS button:** Trail Orange · large · circular · pulsing ring animation
- **User dot on map:** Roamr Blue circle · white border · 2px stroke
- **Online indicator:** Path Green (#1D9E75) dot · 8px
- **Offline indicator:** Smoke Gray (#888780) dot · 8px

---

## What NOT to do
- No gradients on UI elements (only allowed on map overlays)
- No drop shadows heavier than 0.1 opacity
- No more than 3 colors on any single screen
- No decorative illustrations beyond Roamy mascot
- Never use red for anything except critical system errors (Trail Orange handles SOS)
