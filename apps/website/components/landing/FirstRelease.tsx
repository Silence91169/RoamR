import Image from "next/image";
import { DEMO_URL, primary } from "@/lib/demo";

/** Planned scope. Change a line here if the app ships something different. */
const plans = [
  {
    name: "Trips",
    text: "Set a start, stops, a time and a place to meet. Keep the trip invite only, or let travellers ask to join and approve each one yourself.",
  },
  {
    name: "Around Me",
    text: "Off until you turn it on during a trip. Travellers nearby see your rough area, not your exact spot.",
  },
  {
    name: "Exact location",
    text: "Only for the crew you approve. You can stop sharing from the map, and it stops by itself when the trip ends.",
  },
  {
    name: "Calls",
    text: "Voice only, with one friend or the whole crew.",
  },
  {
    name: "Arrival",
    text: "Check in, and the people you choose get a message in Roamr. They need the app too.",
  },
  {
    name: "SOS practice",
    text: "Rehearse an alert before you need one. It won’t contact anybody. In an emergency in India, call 112.",
  },
];

const screens = [
  {
    src: "/assets/demo-home.webp",
    alt: "Demo home screen: a road sign reads Lonavala 29 km, Khopoli 16, Pune 87, above a strip showing who is behind and ahead on the road",
  },
  {
    src: "/assets/demo-map.webp",
    alt: "Demo map screen: eight sample travellers on the road near Khopoli, with buttons to switch between nearby people and your crew",
  },
];

export default function FirstRelease() {
  return (
    <section className="relative z-20 bg-white px-5 py-20 lg:px-12 lg:py-32">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center">
        <div>
          <h2 className="text-5xl leading-[0.92] tracking-[-0.01em] lg:text-[clamp(4rem,6vw,6.5rem)]">
            Have a go in the demo
          </h2>
          <p className="mt-5 max-w-[42ch] text-xl leading-snug text-ink-soft lg:text-2xl lg:leading-snug">
            You’re Raj, on the way from Mumbai to Lonavala with four friends.
            Look around the map, plan a route and message the group. The people
            are made up, and you don’t need an account.
          </p>
          <a href={DEMO_URL} className={`mt-8 ${primary}`}>
            Try the demo
          </a>
        </div>
        <div className="flex gap-4 sm:gap-8 lg:justify-end">
          {screens.map((s) => (
            <Image
              key={s.src}
              src={s.src}
              alt={s.alt}
              width={780}
              height={1688}
              sizes="(min-width: 640px) 300px, 45vw"
              className="h-auto w-full max-w-[300px] min-w-0 flex-1 rounded-2xl border border-night/20 sm:rounded-3xl"
            />
          ))}
        </div>
      </div>

      <h2 className="mt-24 text-5xl leading-[0.92] tracking-[-0.01em] lg:mt-36 lg:text-[clamp(4rem,6vw,6.5rem)]">
        What the first release will do
      </h2>
      <dl className="mt-10 grid gap-x-12 gap-y-9 sm:grid-cols-2 lg:mt-14 lg:grid-cols-3">
        {plans.map((p) => (
          <div key={p.name}>
            <dt className="text-2xl font-semibold">{p.name}</dt>
            <dd className="mt-1.5 max-w-[40ch] text-lg leading-snug text-ink-soft">{p.text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
