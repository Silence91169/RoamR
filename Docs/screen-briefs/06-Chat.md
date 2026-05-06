# Screen 06 — Chat

## Purpose
Real-time group chat. Powered by Socket.IO + MongoDB on the backend.
What makes it unique vs WhatsApp: travel-native message types built in.

## Layout
1. Header: group name · member count · "View on Map" button (Roamr Blue, right)
2. Member avatars row: small circles with online/offline dot indicators
3. Message list (scrollable, newest at bottom)
4. Bottom input bar

## Message types

### Standard text message
- Sent: right aligned · Roamr Blue (#1DBEFC) bubble · white text
- Received: left aligned · surface color bubble · primary text
- Sender name above bubble (received only, first in cluster): 11px Smoke Gray
- Timestamps between clusters: 11px Smoke Gray centered

### Live location card (travel-native)
- Inline card in chat · rounded-xl · 200px wide
- Mini map preview 80px tall · user's moving dot on map
- "Sharing live location · 12 min remaining" · Roamr Blue
- "View on Map" button · Roamr Blue outline
- After 15 min: freezes → shows "Last shared location · 3:42 PM"

### Route share card (travel-native)
- Inline card · rounded-xl
- "Mumbai → Lonavala" 14px weight 500
- "95 km · ~2h 10m" Smoke Gray 12px
- Mini map thumbnail 80px tall with Path Green route line
- "View on Map" button · Roamr Blue outline · full width

### SOS alert card (safety-critical)
- Full width card · Trail Orange (#FF6B35) left border 4px · #FF6B351A bg
- 🚨 "Aman sent an SOS alert" 14px weight 600 · white
- "1.2 km away · 3:47 PM" Smoke Gray 12px
- "View Location" button · Trail Orange · pill · full width

### System messages (centered)
- "Priya joined the group" · 11px · Smoke Gray · italic · centered
- "Leo left the group" · same style
- "Group created by Raj" · same style

## Message bubble details
- Border radius: 18px · flat on sender corner (12px)
- Max width: 75% of screen width
- Padding: 10px horizontal · 8px vertical

## Input bar
- Text input: "Message..." placeholder · flex grow
- Three action icons left of send: 📍 location · 🗺️ route · (📷 Phase 2)
- Send button: Roamr Blue circular 40px · arrow icon
- Background: surface color · top border 1px

## Both light and dark mode required
- Dark: Deep Night bg · #1A2635 received bubbles
- Light: Mist White bg · #ECECEC received bubbles

## Phase 2 (not in MVP)
- Voice messages
- Emoji reactions
- Read receipts
- Message search
- Pinned messages
- Photo sharing
