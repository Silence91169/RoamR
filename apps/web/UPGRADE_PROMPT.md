
# Roamr Landing Page — Stitch + Claude Code Upgrade

Upgrade the existing landing page by merging the best of the Stitch HTML 
design with the current React build. Here is the full Stitch HTML to 
reference visually:

## KEY UPGRADES NEEDED

### 1. Navbar.jsx
- Add backdrop-filter blur(20px) glass effect: `bg-background/40 backdrop-blur-xl`
- Change CTA button to WHITE bg + deep-night text, hover → roamrBlue bg + white text
- Nav links should be ALL CAPS, letter-spacing 0.2em, 12px (label-caps style)
- Height: 80px (h-20), not 64px
- Use border-b border-white/5 always (not just on scroll)

### 2. Hero.jsx
- Replace Three.js star field with a REAL atmospheric travel background image:
  URL: https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=1920&q=80
  Add overlay: `background: linear-gradient(180deg, rgba(15,25,35,0) 0%, rgba(15,25,35,0.9) 80%, #0F1923 100%)`
- Keep the existing star field as a subtle overlay ON TOP of the photo (opacity 0.3)
- Make Roamy mascot 96px, keep pulse rings
- Headline font size: 88px on desktop (text-display), 64px on mobile
- Email form: wrap in a pill container `bg-white/5 border border-white/10 backdrop-blur-md p-2 rounded-full`
  with input inside (no individual border) and orange CTA button
- CTA button text: "Claim Early Access" not "Join Waitlist"
- Below form add grayscale feature icons row (hover removes grayscale):
  person icon + "SOLO EXPLORATION" | group icon + "GROUP DYNAMICS" | emergency icon + "REAL-TIME SOS"
- Replace SVG map preview with a real map image:
  URL: https://images.unsplash.com/photo-1524661135-423995f22d0b?w=800&q=80
  Keep the user dots and badge overlaid on top using absolute positioning

### 3. Features.jsx  
- Change layout: cards should NOT have colored top border
- Instead: each card is `bg-deep-night p-12` with NO top border
- Add a colored icon container: `w-14 h-14 rounded-2xl bg-{color}/10`
- Icon size: 30px
- Card hover: `hover:bg-white/[0.02]` subtle bg change + icon scales 110%
- Wrap entire grid in: `bg-white/5 border border-white/5 rounded-3xl overflow-hidden`
- Cards separated by `gap-px bg-white/5` (divider lines between cells)
- Section label: letter-spacing 0.3em
- Add right-side description paragraph next to headline (flex row on desktop)

### 4. HowItWorks.jsx
- Change to SPLIT layout: steps list on LEFT (5 cols), image on RIGHT (7 cols)
- Right side: use this image in a rounded-3xl container:
  URL: https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&q=80
- Step numbers: `w-12 h-12 rounded-full border border-white/20` 
  hover → `bg-roamrBlue border-roamrBlue` transition
- Remove dashed connector line

### 5. Screenshots.jsx
- Phone mockups: left -rotate-6 translate-y-12, center z-10 with roamrBlue glow shadow, right rotate-6 translate-y-12
- Phone border: `border-[12px] border-white/5` for side phones, `border-[14px] border-white/10` for center
- Center phone glow: `shadow-[0_0_80px_rgba(29,190,252,0.15)]`
- Use these images inside phones:
  Left: https://images.unsplash.com/photo-1512850183-6d7990f42385?w=400&q=80
  Center: https://images.unsplash.com/photo-1573867639040-6dd25fa5f597?w=400&q=80  
  Right: https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=400&q=80
- Section label: "APP INTERFACE", headline: "The companion for every step"

### 6. RoamyMoods.jsx
- Layout: `flex flex-wrap justify-between` (spread across full width)
- Each mood: icon in `w-16 h-16 bg-white/5 rounded-2xl border` container
- Hover states per mood:
  Normal → `hover:bg-white hover:text-deep-night`
  Happy → `hover:bg-roamrBlue hover:text-white` 
  Group → `hover:bg-duskPurple hover:text-white`
  Alert → `hover:bg-trailOrange hover:text-white` with pulse animation
- Labels: 10px ALL CAPS

### 7. Waitlist.jsx
- Add decorative blur orbs (absolute positioned, pointer-events-none):
  Top right: `w-[500px] h-[500px] bg-roamrBlue/5 blur-[120px]`
  Bottom left: `w-[500px] h-[500px] bg-trailOrange/5 blur-[120px]`
- Wrap content in: `bg-white/5 border border-white/10 rounded-[48px] p-12 md:p-32`
- Headline: "Be the first to roam." — Syne 700, 64px
- Email input: `h-16 bg-deepNight/50 border border-white/10 rounded-full`
- CTA button: WHITE bg + deep-night text, hover → roamrBlue
- Add avatar stack below form:
  3 overlapping circle avatars (`-space-x-3`) + "2,400+ TRAVELERS WAITING" text
  Use placeholder colored circles (bg-roamrBlue, bg-trailOrange, bg-pathGreen) 
  with initials instead of real images

### 8. Footer.jsx
- Grid: `grid-cols-1 md:grid-cols-12`
- Left col (5 cols): logo + description + social icon circles
- Right col (7 cols): 3 link columns (Product, Company, Legal)
- Social icons: `w-10 h-10 rounded-full border border-white/10` circles
- Bottom bar: separated by `border-t border-white/5 mt-24 pt-8`
- Copyright: 10px, smoke-gray, tracking-[0.2em], uppercase

### 9. Global CSS additions in index.css
- Add `.backdrop-blur-xl { backdrop-filter: blur(20px); }`
- Ensure `border-white/5` and `border-white/8` utilities work
- Add smooth scroll: `html { scroll-behavior: smooth; }`

Keep all existing GSAP, Framer Motion animations. 
Keep React Hook Form + Supabase waitlist logic.
Keep all brand colors and fonts.
Run pnpm dev and confirm no errors.
