# Roamr — Web Landing Page Design Spec
> Feed this file to Stitch to design the Roamr marketing website.

---

## Project
**Product:** Roamr — social travel app
**Deliverable:** Marketing landing page (desktop web, React + Vite)
**Goal:** Explain the app, build hype, capture waitlist emails

---

## Brand Identity

### App name & tagline
- Name: **Roamr**
- Primary tagline: **TRAVEL TOGETHER.**
- Alternates: MOVE AS ONE. · YOUR CREW. YOUR ROUTE.

### Mascot
- Name: **Roamy**
- Shape: A friendly map pin with a face (like a Google Maps pin but with eyes, a smile, rosy cheeks)
- Use in: Hero section (happy mood), empty states, SOS section (alert mood)
- Happy mood: big smile, wide eyes, rosy cheeks
- Alert/SOS mood: wide scared eyes, open mouth

### Colors
| Token | Hex | Usage |
|---|---|---|
| Deep Night | #0F1923 | Page background (dark) |
| Roamr Blue | #1DBEFC | Brand accent, links, highlights, user dots |
| Trail Orange | #FF6B35 | Primary CTAs, SOS, waitlist button |
| Path Green | #1D9E75 | Routes, success, online indicators |
| Dusk Purple | #534AB7 | Groups feature, secondary accents |
| Mist White | #F0F8FF | Cards, light surfaces |
| Smoke Gray | #888780 | Secondary text, disabled states |

### Typography
- **Headings:** Syne — weight 700–800, letter-spacing -1px
- **Body:** DM Sans — weight 400–500
- **Labels/badges:** DM Sans — 11–12px, letter-spacing 1.5px, ALL CAPS
- Display size: 56–72px
- Section headers: 36–42px
- Body text: 16px, line-height 1.7

### Design rules
- Dark mode primary (Deep Night background)
- No gradients on UI elements
- No drop shadows heavier than 0.1 opacity
- Max 3 colors per section
- Pill-shaped buttons (border-radius: 100px)
- Card border-radius: 12px
- Clean, flat, premium feel — inspired by Linear + Vercel but warmer

---

## Page Sections

### 1. Navbar (sticky)
- Left: Map pin logo SVG (Roamr Blue) + "ROAMR" wordmark (Syne, white, bold)
- Center: Nav links — Features · How it works · Safety · Download
- Right: "Join Waitlist" button — Trail Orange pill, white text
- Background: Deep Night with subtle bottom border (rgba white 8%)

### 2. Hero
- **Layout:** Centered, full viewport height
- **Top badge:** Pill badge — "NOW IN EARLY ACCESS" with a Roamr Blue dot
- **Mascot:** Roamy (happy face) centered, ~120px, with 2 concentric pulse rings in Roamr Blue
- **Headline:** "TRAVEL TOGETHER." — Syne 700, 64–72px, white. "TOGETHER." in Roamr Blue
- **Subheadline:** "See who's traveling your route. Move with friends in real time. Stay safe wherever you roam." — DM Sans, 18px, Smoke Gray
- **Waitlist form:** Email input (dark surface, rounded pill) + "Join Waitlist" button (Trail Orange pill) side by side
- **Trust note:** "Free forever · No spam · Early access perks" — 12px, Smoke Gray, Path Green checkmark
- **Mode pills:** 3 pills in a row — "Solo Mode" (Roamr Blue tint) · "Group Mode" (Dusk Purple tint) · "SOS Safety" (Trail Orange tint)
- **Map preview:** Decorative dark map card showing route line (Path Green), 3 user dots (Roamr Blue), "3 travelers nearby" badge

### 3. Features
- **Layout:** 2x2 grid of feature cards
- **Section label:** "FEATURES" — 12px, Roamr Blue, letter-spacing 2px
- **Section headline:** "Everything you need to travel smarter"
- Card 1 — **Solo Mode** (Roamr Blue accent)
  - Icon: person with location pin
  - Title: "Solo Mode"
  - Body: "Discover other travelers on your route. Connect, follow, and explore together."
- Card 2 — **Group Mode** (Dusk Purple accent)
  - Icon: group of people
  - Title: "Group Mode"
  - Body: "Create a group, invite your crew, and track everyone live on a shared map."
- Card 3 — **SOS Safety** (Trail Orange accent)
  - Icon: alert/shield
  - Title: "SOS Safety"
  - Body: "One tap broadcasts your location to your group and emergency contacts instantly."
- Card 4 — **Live Map** (Path Green accent)
  - Icon: map/route
  - Title: "Live Map"
  - Body: "Real-time navigation built for groups. See everyone's position on one shared map."

### 4. How It Works
- **Layout:** 3 steps, horizontal on desktop
- **Section label:** "HOW IT WORKS"
- **Section headline:** "Up and running in 3 steps"
- Step 1: Create your profile → Step 2: Start or join a group → Step 3: Travel together live
- Each step has: number badge (Roamr Blue) · icon · title · description
- Connected by a dashed line between steps

### 5. App Screenshots
- **Layout:** 3 phone mockups side by side, center one elevated/larger
- Phones show: Home screen · Map/Live tracking screen · Groups screen
- Dark phone frame
- Subtle Roamr Blue glow behind center phone
- Caption below: "Available on iOS & Android"

### 6. Roamy Mood Showcase
- **Layout:** Horizontal strip, dark card background
- **Headline:** "Meet Roamy — your travel companion"
- Show 4 Roamy moods in a row with labels:
  - Normal (browsing) · Happy (on a trip) · Group (with friends) · SOS Alert (emergency)
- Each mood: mascot SVG + label below

### 7. Waitlist CTA Section
- **Layout:** Full-width dark card, centered content
- **Background:** Slightly lighter than page bg (#1A2635)
- **Headline:** "Be the first to roam." — Syne 700, 48px
- **Sub:** "Join thousands of travelers waiting for Roamr. Early access coming soon."
- **Form:** Email input + "Claim My Spot" button (Trail Orange, large pill)
- **Social proof:** "2,400+ travelers already waiting" with Path Green dot

### 8. Footer
- Left: Roamr logo + wordmark + tagline "TRAVEL TOGETHER."
- Center: Links — Product · Company · Legal
- Right: Social icons — Twitter/X · Instagram · GitHub
- Bottom bar: "© 2025 Roamr. Built for travelers." — Smoke Gray, 12px
- Top border: rgba white 8%

---

## Component Specs

### Primary Button
- Background: #FF6B35 (Trail Orange)
- Text: white, DM Sans 500, 15px
- Height: 52px
- Border-radius: 100px (pill)
- Padding: 0 28px

### Secondary Button
- Background: transparent
- Border: 1px solid #1DBEFC
- Text: #1DBEFC
- Same shape as primary

### Email Input
- Background: rgba(255,255,255,0.05)
- Border: 0.5px solid rgba(255,255,255,0.12)
- Border-radius: 100px
- Text: white, placeholder Smoke Gray
- Height: 52px
- Padding: 0 20px

### Feature Card
- Background: #1A2635
- Border: 0.5px solid rgba(255,255,255,0.08)
- Border-radius: 12px
- Padding: 28px
- Accent: colored top border (3px, feature color)

### Mode Pill
- Border-radius: 100px
- Padding: 6px 16px
- Font: DM Sans 500, 12px
- Background: 10% opacity of feature color
- Border: 0.5px solid 25% opacity of feature color

---

## Assets available
- `/Logo/Primary Logo.svg` — full logo with wordmark
- `/Logo/Wordmark.svg` — text only
- `/Logo/Roamy Mascot.svg` — mascot only
- `/Logo/Moods/Happy Mood.svg` — happy Roamy
- `/Logo/Moods/Mood Normal Image.svg` — normal Roamy
- `/Logo/Moods/Mood SOS.svg` — SOS Roamy
- `/Logo/Moods/Mood Group Image.svg` — group Roamy
- `/Logo/Moods/Mood Offline.svg` — offline Roamy
- `/Logo/App Icon.svg` — app icon

---

## Tech stack (for Claude Code handoff)
- React 18 + Vite
- Tailwind CSS v3 (brand colors as custom tokens)
- GSAP + ScrollTrigger (scroll animations)
- React Hook Form (waitlist)
- Supabase (email storage)
- Lucide React (icons)
- Google Fonts: Syne + DM Sans
- Deploy: Vercel
