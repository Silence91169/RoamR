# Screen 08 — SOS

## Purpose
Emergency alert. One tap broadcasts user's location to nearby travelers + trusted contacts.
Most critical safety feature. Must feel urgent but also reassuring.

## Trigger
- Accessed via floating SOS button on Home or Map screen
- Long press (1.5s) to prevent accidental activation

## States

### State 1: Confirmation (before sending)
- Full screen overlay: Deep Night at 0.95 opacity
- Roamy mascot (Mood SOS) centered · large
- Headline: "Send SOS Alert?" · 22px · white · weight 500
- Body: "This will broadcast your live location to nearby travelers and your trusted contacts."
- Hold button: Trail Orange · circular · large (100px) · "HOLD TO SEND" label
- Cancel: white text button below · "Cancel"
- Countdown ring animates around hold button while pressing

### State 2: Alert Active (after sending)
- Background: Trail Orange tinted overlay (0.15 opacity) over map
- Pulsing ring animation around user's location dot on map
- Status bar: Trail Orange · "SOS ACTIVE — Broadcasting location"
- Card at bottom: "Alert sent to 4 nearby travelers + 2 trusted contacts"
- List: names / avatars of who was notified · their distance
- "Cancel SOS" button: white · pill · below card

### State 3: SOS Received (another user's alert)
- Push notification received
- In-app banner: Trail Orange · "SOS from Aman — 1.2 km away" · "View" button
- In Chat: Trail Orange system message card

## Trusted contacts setup (Profile screen → Settings)
- Not part of SOS screen itself
- Linked from SOS confirmation: "Manage trusted contacts →"

## Always dark mode for SOS screens (both states)
