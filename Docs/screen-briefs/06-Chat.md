# Screen 06 — Chat

## Purpose
Real-time group chat. Powered by Socket.IO + MongoDB on the backend.

## Layout
1. Header: group name · member count · "View on Map" button (Roamr Blue, right)
2. Member avatars row: small circles with online/offline dot indicators
3. Message list (scrollable, newest at bottom):
   - Sent messages: right aligned · Roamr Blue bubble · white text
   - Received messages: left aligned · surface color bubble · primary text
   - System messages: centered · italic · Smoke Gray · e.g. "Aman joined the group"
   - Timestamps: between message clusters · 11px · Smoke Gray · centered
4. Bottom input bar:
   - Text input: "Message..." placeholder
   - Send button: Roamr Blue · arrow icon · circular 40px

## Message bubble
- Border radius: 18px · flat on the sender corner (12px)
- Max width: 75% of screen
- Sender name above bubble (only for received, first in cluster): 11px · Smoke Gray
- Timestamp below last message in cluster: 11px · Smoke Gray

## System events (in chat)
- "Priya shared a route" → tappable card in chat showing route preview
- "SOS alert from Aman" → Trail Orange card · urgent · "View Location" button

## Both light and dark mode required
- Dark: Deep Night bg · #1A2635 bubbles for received
- Light: Mist White bg · #ECECEC bubbles for received
