# Devices

"Tested" means the tests ran it. "Untested" means it is built to work and nobody has tried it.

| | Lowest version | State |
| --- | --- | --- |
| Chrome on a computer | Current | **Tested:** every flow, with calls between five people |
| Chrome on Android, Safari on iPhone | Current | Untested on a phone |
| Firefox, desktop Safari | Current | Untested |
| Android app | Android 7 (API 24), targets 36 | See the release checklist |
| iPhone app | iOS 16.4 | Untested. Needs a Mac or EAS, and an Apple developer account |

The lowest versions are those of Expo SDK 58 and React Native 0.88, read from the installed packages.

## What each platform can do

| | Android app | iPhone app | Browser |
| --- | --- | --- | --- |
| Stay in a call with the screen locked | Built: a microphone service with a notification | Built: background audio | Android usually, iPhone no |
| Ring when the app is closed | Notification only | Notification only | No |
| Share location with the app closed | No | No | No |
| Choose earphones or speaker | Built | Built: system picker | Chrome only |

## Try on real phones before release

1. Five people in one crew call for 20 minutes, two of them on Bluetooth earphones.
2. Lock the screen for 10 minutes. Both sides should still hear each other.
3. Walk out of Wi-Fi range mid-call. It should return within a minute.
4. Take an ordinary phone call during a crew call, then come back.
5. Unplug earphones mid-call.
6. Refuse the microphone and location, then allow them in Settings.
7. Share location for an hour while riding, and note the battery used.
