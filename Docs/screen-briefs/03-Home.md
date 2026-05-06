# Screen 03 — Home

## Purpose
The main feed. User lands here after sign in.
Shows nearby travelers, quick map preview, and SOS access.

## Layout (top to bottom)
1. Header: "Hi, [Name] 👋" left · notification bell icon right
2. Search bar: "Search places, routes..." · Smoke Gray placeholder
3. Map mini-preview card: 160px tall · shows live map with user dots · tappable → full Map screen
4. Section: "Nearby Travelers" · subtitle: "X people within 5km"
5. Horizontal scroll: traveler cards (avatar · name · distance · route tag)
6. Section: "Active Groups"
7. Vertical list: group cards (group name · member count · live dot if active)
8. Floating SOS button: bottom right · Trail Orange · circular · 56px · above tab bar

## Traveler card
- Avatar: circular 40px · Roamr Blue border
- Name: 14px · weight 500
- Distance: "1.2 km away" · 12px · Smoke Gray
- Route tag: pill · Dusk Purple bg · white text · e.g. "Mumbai → Pune"

## Group card
- Group name: 16px · weight 500
- Member avatars: stacked circles (max 3 shown + count)
- Live indicator: Path Green dot if active · Smoke Gray if inactive

## Tab bar (bottom)
4 tabs: Home · Map · Groups · Profile
Active tab: Roamr Blue icon + label
Inactive: Smoke Gray icon

## Both light and dark mode required
