# What RoamR keeps, and for how long

A database task clears expired data every minute (`private.tidy`).

| Data | Who can see it | Kept |
| --- | --- | --- |
| Exact position | Approved crew, while you share on a running trip | Latest only. Deleted when you stop, leave, are removed or the trip ends, or after 2 hours |
| Around Me square | Other travelers with Around Me on, as an area | 30 minutes, or until you turn it off |
| Place sent in a chat | That chat | 1 hour |
| Messages | That chat | Until you delete them, the trip or your account |
| Trip plan | Approved members. Others see towns, date and distance, only if the trip is open to requests | Until deleted |
| Arrival check-ins | The people you chose | With the trip |
| Trip budget and expenses | Approved trip members | With the trip. Members can remove expenses they added |
| Call records (who, when) | People in that chat | 90 days |
| Call audio | Nobody. It is never recorded | Not kept |
| Notifications | You | 60 days |
| Reports | Authorized moderators | 2 years |
| Practice SOS | Nobody. It makes no network request | Not kept |

**Deleting an account** is immediate, in You. Trips with other members pass to whoever joined first. Other trips, messages, positions and contacts go with the account. Shared expense records stay with transferred trips, and the deleted account's name and profile are removed from them. Reports stay for their usual retention period with links to deleted accounts removed.

**On the device:** trips and chats are saved for offline use, per account, and cleared on sign-out or when access is lost.

**Analytics:** there are none. Server logs hold no message text, positions, search text or tokens.

**Other companies involved:** Supabase (all data), LiveKit (call audio in transit), openrouteservice (places searched and route points, from our server, without the account), OpenFreeMap (the map area viewed, from the device), Expo, Apple and Google (notification titles).

## Reading reports

An enrolled moderator with a verified email can open **You → Moderation** to
review reports. Marking a report reviewed records the action. Decisions about
account restrictions are managed through Supabase Authentication.
