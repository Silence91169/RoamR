"use client";

import { useEffect, useRef, useState } from "react";
import { ROAD } from "@/lib/route";

const WIDTH = 1600;
const HEIGHT = 2000;

/** Every position is a share of the road's length, from Manali (0) to Rohtang Pass (1). */
const stops = [
  { you: 0, isha: 0, aarav: 0 },
  { you: 0.077, isha: 0, aarav: 0 },
  { you: 0.214, isha: 0.18, aarav: 0.145 },
  { you: 0.4, isha: 0.355, aarav: 0.27 },
  { you: 0.662, isha: 0.6, aarav: 0.27 },
  { you: 1, isha: 0.985, aarav: 0.968 },
];

const steps = [
  {
    where: "Bahang, 4 km from Manali",
    title: "See who’s going your way",
    text: "Turn on Around Me during a trip and travellers headed the same way show up. You’ll see roughly where they are, never the exact spot, and they’ll see the same of you.",
  },
  {
    where: "Kothi, 11 km",
    title: "Keep your crew in sight",
    text: "Send your friends a link to the trip. Everyone who agrees to share moves on the same map, so nobody has to ask how far back you are.",
  },
  {
    where: "Gulaba, 20 km",
    title: "Know where a phone went quiet",
    text: "Say Aarav’s battery dies. The crew can still see where Aarav was last, and how long ago that was.",
  },
  {
    where: "Marhi, 32 km",
    title: "Talk with the map open",
    text: "Call one friend, or start a call the whole crew can join. If Aarav’s phone comes back, Aarav can join late.",
  },
  {
    where: "Rohtang Pass, 49 km",
    title: "Tell them you made it",
    text: "Check in when you arrive. Location sharing ends with the trip, and the route stays in your history.",
  },
];

const strangers = [
  { name: "Meera", at: 0.118 },
  { name: "Kabir", at: 0.036 },
  { name: "Zoya", at: 0.152 },
];

const places = [
  { name: "Manali", hi: "मनाली", x: 660, y: 1850, size: "text-lg font-semibold" },
  { name: "Solang Valley", hi: "सोलांग", x: 215, y: 915, size: "text-base font-medium" },
  { name: "Marhi", hi: "मढ़ी", x: 975, y: 560, size: "text-base font-medium" },
  { name: "Rohtang Pass, 3,977 m", x: 1010, y: 195, size: "text-lg font-semibold" },
  { name: "Patalsu Peak, 4,230 m", x: 560, y: 440, size: "text-sm" },
  { name: "Bhrigu Peak, 4,270 m", x: 1130, y: 1150, size: "text-sm" },
];

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function Person({
  name,
  color,
  side = "right",
  refer,
  note,
  hidden,
  rough,
}: {
  name: string;
  color?: string;
  side?: string;
  refer: (element: HTMLDivElement | null) => void;
  note?: string;
  hidden?: boolean;
  /** Drawn as an area, because strangers never see an exact position. */
  rough?: boolean;
}) {
  return (
    <div
      ref={refer}
      className={`absolute transition-opacity duration-300 ${hidden ? "opacity-0" : ""}`}
    >
      <span
        className={`absolute -translate-1/2 rounded-full ${
          rough ? "size-20 border-2 border-night/60 bg-night/25" : `size-4 border-2 border-white ${color}`
        }`}
      />
      <span
        className={`absolute -translate-y-1/2 rounded-sm bg-white px-1.5 pt-1 pb-0.5 text-sm leading-none font-semibold whitespace-nowrap ${
          rough ? "-translate-x-1/2" : side === "left" ? "right-3.5" : "left-3.5"
        }`}
      >
        {name}
        {note ? <span className="mt-0.5 block font-normal">{note}</span> : null}
      </span>
    </div>
  );
}

export default function Journey({ children }: { children: React.ReactNode }) {
  const [step, setStep] = useState(0);
  const sheet = useRef<HTMLDivElement>(null);
  const road = useRef<SVGPathElement>(null);
  const driven = useRef<SVGPathElement>(null);
  const cards = useRef<(HTMLElement | null)[]>([]);
  const people = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    const path = road.current;
    if (!path) return;

    const length = path.getTotalLength();
    const points = Array.from({ length: 1001 }, (_, i) =>
      path.getPointAtLength((length * i) / 1000),
    );
    const at = (share: number) => {
      const i = Math.min(share * 1000, 999.999);
      const a = points[Math.floor(i)];
      const b = points[Math.floor(i) + 1];
      return { x: mix(a.x, b.x, i % 1) / WIDTH, y: mix(a.y, b.y, i % 1) / HEIGHT };
    };
    const place = (name: string, share: number) => {
      const element = people.current[name];
      if (!element) return;
      const { x, y } = at(share);
      element.style.left = `${x * 100}%`;
      element.style.top = `${y * 100}%`;
    };
    for (const s of strangers) place(s.name, s.at);

    let frame = 0;
    const draw = () => {
      frame = 0;
      // On phones the map covers the top half, so text is read lower down.
      const line = window.innerHeight * (window.innerWidth >= 1024 ? 0.55 : 0.78);
      const middles = cards.current.map((card) => {
        const box = card!.getBoundingClientRect();
        return box.top + box.height / 2 - line;
      });
      // The first screen is the start of the drive, however tall it is.
      middles[0] = -window.scrollY;
      const next = middles.findIndex((middle) => middle > 0);
      let progress = next === -1 ? middles.length - 1 : 0;
      if (next > 0) {
        progress = next - middles[next] / (middles[next] - middles[next - 1]);
      }
      const i = Math.min(Math.floor(progress), stops.length - 2);
      const t = progress - i;
      const [from, to] = [stops[i], stops[i + 1]];
      const you = mix(from.you, to.you, t);

      place("You", you);
      place("Isha", mix(from.isha, to.isha, t));
      place("Aarav", mix(from.aarav, to.aarav, t));
      const eye = at(you);
      sheet.current?.style.setProperty("--x", String(eye.x));
      sheet.current?.style.setProperty("--y", String(eye.y));
      driven.current?.setAttribute("stroke-dashoffset", String(1 - you));
      setStep(Math.round(progress));
    };
    const request = () => {
      frame ||= requestAnimationFrame(draw);
    };

    draw();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
    };
  }, []);

  const quiet = step === 3 || step === 4;

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <section
        ref={(element) => {
          cards.current[0] = element;
        }}
        className="flex flex-col px-5 pt-5 lg:min-h-svh lg:px-12 lg:py-8"
      >
        {children}
      </section>

      <div
        role="img"
        aria-label="Relief map of the mountain road from Manali to Rohtang Pass, with travellers moving along it"
        className="map-frame sticky top-0 z-10 h-[50svh] overflow-hidden bg-[#dfe5d6] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:h-svh"
      >
        <div
          ref={sheet}
          className="map-sheet"
          style={{ "--x": 0.4, "--y": 0.9 } as React.CSSProperties}
        >
          <picture>
            <source media="(min-width: 1024px)" srcSet="/assets/manali-rohtang.webp" />
            <img
              src="/assets/manali-rohtang-small.webp"
              alt=""
              width={WIDTH}
              height={HEIGHT}
              fetchPriority="high"
              className="absolute inset-0 size-full"
            />
          </picture>
          <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} fill="none" strokeLinejoin="round" strokeLinecap="round" className="absolute inset-0 size-full">
            <path ref={road} d={ROAD} stroke="#0f1923" strokeWidth="7" />
            <path
              ref={driven}
              d={ROAD}
              pathLength={1}
              strokeDasharray="1 1"
              strokeDashoffset={1}
              stroke="#ff6b35"
              strokeWidth="9"
            />
          </svg>
          {places.map((p) => (
            <span
              key={p.name}
              className={`map-label leading-tight ${p.size}`}
              style={{ left: `${p.x / 16}%`, top: `${p.y / 20}%` }}
            >
              {p.name}
              {p.hi ? <span lang="hi" className="ml-1.5 font-normal">{p.hi}</span> : null}
            </span>
          ))}
          {strangers.map((s) => (
            <Person
              key={s.name}
              name={s.name}
              rough
              hidden={step > 1}
              refer={(element) => {
                people.current[s.name] = element;
              }}
            />
          ))}
          <Person
            name="Aarav"
            side={step === 4 ? "right" : "left"}
            color={quiet ? "bg-[#888780]" : "bg-[#534ab7]"}
            note={step === 3 ? "last seen 12 min ago" : step === 4 ? "last seen 40 min ago" : undefined}
            hidden={step < 2}
            refer={(element) => {
              people.current.Aarav = element;
            }}
          />
          <Person
            name="Isha"
            note={step === 4 ? "on the crew call" : undefined}
            side="left"
            color="bg-[#534ab7]"
            hidden={step < 2}
            refer={(element) => {
              people.current.Isha = element;
            }}
          />
          <div
            ref={(element) => {
              people.current.You = element;
            }}
            className="absolute"
          >
            <span className="absolute size-6 -translate-1/2 rounded-full border-[3px] border-white bg-sky" />
            <span className="absolute left-4 -translate-y-1/2 rounded-sm bg-night px-1.5 pt-1 pb-0.5 text-sm leading-none font-semibold whitespace-nowrap text-white">
              {step === 4 ? "You, on the crew call" : "You"}
            </span>
          </div>
        </div>
      </div>

      <div className="px-5 lg:px-12">
        {steps.map((s, i) => (
          <section
            key={s.title}
            ref={(element) => {
              cards.current[i + 1] = element;
            }}
            className="flex min-h-[62svh] flex-col justify-center py-10 lg:min-h-[95svh]"
          >
            <p className="text-lg font-medium text-ink-soft lg:text-xl">{s.where}</p>
            <h2 className="mt-2 text-5xl leading-[0.92] tracking-[-0.01em] lg:text-[clamp(4rem,6vw,6.5rem)]">
              {s.title}
            </h2>
            <p className="mt-4 max-w-[42ch] text-xl leading-snug text-ink-soft lg:mt-6 lg:text-2xl lg:leading-snug">
              {s.text}
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}
