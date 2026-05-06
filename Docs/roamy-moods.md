# Roamy — Mood System

Roamy's face reflects the user's current app state.
This makes the mascot functional, not just decorative.

## Mood map

| Mood | When shown | Expression |
|------|-----------|------------|
| Sad | No group, no active trip, empty states | Droopy eyes, small frown, maybe a tear |
| Normal | Default / browsing | Neutral friendly face |
| Happy | On an active trip, traveling | Big smile, wide eyes, rosy cheeks |
| Very Happy | Trip completed successfully | Huge grin, star eyes, celebratory |
| Group | Inside a group with members | Smile, small friend pins around |
| SOS Alert | SOS active or received | Wide scared eyes, open mouth, pulse rings |
| Offline | User or friend offline | Half-closed eyes, Zzz, grayed out |

## SVGs needed in Logo/Moods/

Already done:
- Mood Normal Image.svg ✅
- Happy Mood.svg ✅
- Mood SOS.svg ✅
- Mood Group Image.svg ✅
- Mood Offline.svg ✅

Still needed (design in Claude Design):
- Mood Sad.svg — for empty states, no groups
- Mood Very Happy.svg — for trip completion screen
- Mood Alert.svg — for SOS received (different from SOS sent)

## Usage by screen

| Screen | Roamy mood |
|--------|-----------|
| Splash | Normal |
| Onboarding slide 1 | Normal |
| Onboarding slide 2 | Group |
| Onboarding slide 3 | SOS |
| Home — no groups | Sad |
| Home — has groups | Normal |
| Groups — empty | Sad |
| Groups — active trip | Happy |
| Chat — SOS card | Alert |
| Routes — empty | Sad |
| Routes — trip complete | Very Happy |
| SOS — confirmation | Alert |
| Profile | Normal |
| Loading states | Normal (spinning compass ticks) |
