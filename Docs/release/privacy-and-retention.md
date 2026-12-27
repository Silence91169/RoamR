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
| Call records (who, when) | People in that chat | 90 days |
| Call audio | Nobody. It is never recorded | Not kept |
| Notifications | You | 60 days |
| Reports | The project's owner | 2 years |
| Practice SOS | Nobody. It makes no network request | Not kept |

**Deleting an account** is immediate, in You. Trips with other members pass to whoever joined first. Other trips, messages, positions and contacts go with the account. Reports about a person stay, without the link to the deleted account.

**On the device:** trips and chats are saved for offline use, per account, and cleared on sign-out or when access is lost.

**Analytics:** there are none. Server logs hold no message text, positions, search text or tokens.

**Other companies involved:** Supabase (all data), LiveKit (call audio in transit), openrouteservice (places searched and route points, from our server, without the account), OpenFreeMap (the map area viewed, from the device), Expo, Apple and Google (notification titles).

## Reading reports

There is no moderation screen yet. In Supabase's SQL editor:

```sql
select r.created_at, r.reason, r.detail, a.display_name as reporter, b.display_name as about, r.subject, r.trip_id, r.message_id
from private.reports r left join public.profiles a on a.id = r.reporter left join public.profiles b on b.id = r.subject
order by r.created_at desc;
```

Someone has to check this regularly before RoamR opens to strangers. To shut an account out, ban or delete the user under Authentication.
