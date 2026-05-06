# Screen 09 — Profile

## Purpose
User info, travel history, settings, trusted contacts, sign out.

## Layout (top to bottom)
1. Header: "Profile"
2. Profile card:
   - Avatar: circular 80px · Roamr Blue border 3px
   - Name: 20px · weight 500
   - "Edit Profile" link · Roamr Blue · right
   - Stats row: "12 Routes" · "3 Groups" · "48 km traveled" (tappable)
3. Section: "Travel History"
   - Route cards (condensed): from → to · date · distance
   - "See all" link
4. Section: "Trusted Contacts" (for SOS)
   - Contact rows: avatar · name · "Remove" link
   - "+ Add Contact" row · Roamr Blue
5. Section: "Settings"
   - Location sharing: toggle · on/off
   - Show me to nearby travelers: toggle
   - Notifications: toggle
   - Dark mode: toggle (Auto / Light / Dark)
   - Privacy: link
   - Help: link
6. Sign out button: Smoke Gray · outline · pill · bottom

## Last seen location note
- Under avatar: small · Smoke Gray
- "Last seen: Mumbai, 2 min ago" — pulls from Supabase last_seen field

## Both light and dark mode required
- Settings toggles: Roamr Blue when on · Smoke Gray when off
