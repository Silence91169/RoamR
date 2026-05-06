# Screen 04 — Map

## Purpose
Full screen live map. Core experience. Always dark mode.
User sees themselves, nearby travelers, and group members as live dots.

## Layout
- Full bleed map (MapLibre dark theme) — no padding, edge to edge
- Floating top bar: semi-transparent dark pill · search input + filter icon
- My location dot: Roamr Blue · white border · 3px stroke · pulsing ring
- Nearby user dots: Roamr Blue · smaller · no pulse
- Group member dots: Dusk Purple (#534AB7) · labeled with first name below
- Route overlay: Path Green (#1D9E75) polyline · 3px stroke
- Floating bottom sheet (collapsed): shows "12 travelers nearby" · swipe up to expand
- Bottom sheet expanded: shows traveler list (same card as Home screen)
- SOS button: Trail Orange · circular · 56px · bottom right · above bottom sheet

## Map controls (right side, floating)
- Zoom in / Zoom out buttons: semi-transparent dark · stacked
- Center on me button: Roamr Blue icon

## User dot tap
- Tapping a nearby user dot shows a popup card:
  Name · "2.4 km away" · route tag · "Connect" button (Roamr Blue outline)

## MVP map style
- MapTiler dark style (always dark for MVP)
- Style URL: https://api.maptiler.com/maps/dataviz-dark/style.json

## Phase 2 — map style switcher (future)
Add a map style toggle button (top right of map controls):
- Dark (default) → MapTiler dataviz-dark
- Light → MapTiler streets
- Satellite → MapTiler satellite
Implementation: single styleUrl state variable, swap on toggle. 3 lines of code.

## Always dark mode for MVP
- Map screen is always dark — no light mode variant in Phase 1
- UI overlays use Deep Night (#0F1923) at 0.85 opacity

## Do not include
- Bottom tab bar (map is full screen, use back gesture)
