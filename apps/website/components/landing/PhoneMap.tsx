"use client";

import { useEffect, useRef, useState } from "react";

export type Mode = "solo" | "group";

const ROUTE = "M52 392C46 330 142 330 150 268S238 214 206 150 122 128 134 84";

const nearby = [
  { name: "Meera", x: 196, y: 232, status: "Riding to Solang, 1.2 km ahead" },
  { name: "Kabir", x: 82, y: 268, status: "Walking to Vashisht, 600 m away" },
  { name: "Zoya", x: 232, y: 128, status: "Heading up to Rohtang, 3 km ahead" },
];

const group = [
  { name: "You", path: ROUTE, from: "4%", to: "62%", eta: "18 min", color: "bg-sky" },
  { name: "Aarav", path: "M250 392C262 320 236 262 226 214S150 116 134 84", from: "0%", to: "70%", eta: "12 min", color: "bg-[#b9b3ff]" },
  { name: "Isha", path: "M20 196C54 206 62 156 90 150S122 116 134 84", from: "0%", to: "55%", eta: "9 min", color: "bg-[#7fe0bf]" },
];

function Dot({ label, className }: { label: string; className: string }) {
  return (
    <span className={`grid size-9 place-items-center rounded-full border-2 border-white text-sm font-bold text-night ${className}`}>
      {label}
    </span>
  );
}

/** A working miniature of the app's map screen, drawn in SVG so it stays light. */
export default function PhoneMap({ mode }: { mode: Mode }) {
  const [selected, setSelected] = useState(0);
  const [greeted, setGreeted] = useState<string[]>([]);
  const [playing, setPlaying] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setPlaying(true);
        observer.disconnect();
      },
      { threshold: 0.5 },
    );
    if (root.current) observer.observe(root.current);
    return () => observer.disconnect();
  }, []);

  const person = nearby[selected];
  const travellers = mode === "group" ? group : group.slice(0, 1);

  return (
    <div ref={root} className={`w-fit rounded-[2.75rem] bg-night p-2.5 ${playing ? "playing" : ""}`}>
      <div className="relative h-[570px] w-[280px] overflow-hidden rounded-[2.2rem] bg-[#16232f] text-white">
        <svg aria-hidden="true" viewBox="0 0 280 570" className="absolute inset-0" fill="none">
          <g stroke="#223443" strokeWidth="1.5">
            <path d="M170-10c60 30 90 70 130 60M150 10c50 50 100 80 150 74M120 20c50 70 120 100 180 92" />
            <path d="M-10 60c40 0 60 40 40 70s-30 40-50 40M-10 40c60-10 90 50 66 96s-40 60-70 62" />
            <path d="M200 300c30-20 60-10 90-30M190 330c40-24 70-10 100-34M186 362c40-24 80-14 110-34" />
          </g>
          <path d="M-10 300C40 290 60 240 110 220S170 130 290 180" stroke="#1d3b50" strokeWidth="16" />
          <g stroke="#33475a" strokeWidth="5" strokeLinecap="round">
            <path d="M-10 420C60 380 110 390 160 360S250 330 290 350" />
            <path d="M20 196C54 206 62 156 90 150S122 116 134 84L150 -10" />
            <path d="M250 392C262 320 236 262 226 214S150 116 134 84" />
            <path d={ROUTE} />
          </g>
          {travellers.map((t) => (
            <path key={t.name} d={t.path} stroke="#1d9e75" strokeWidth="5" strokeLinecap="round" />
          ))}
          <path d="M134 86c-9-11-14-17-14-24a14 14 0 1 1 28 0c0 7-5 13-14 24Z" fill="#ff6b35" />
          <circle cx="134" cy="62" r="5" fill="#fff" />
        </svg>

        <div className="absolute top-3 left-3 rounded-full bg-night px-3.5 py-1.5 text-xs font-semibold">
          {mode === "solo" ? "Old Manali to Solang" : "Meet at Solang"}
        </div>

        {mode === "solo"
          ? nearby.map((p, i) => (
              <button
                key={p.name}
                type="button"
                aria-pressed={i === selected}
                aria-label={`${p.name}, ${p.status}`}
                onClick={() => setSelected(i)}
                className="absolute grid size-11 -translate-1/2 place-items-center"
                style={{ left: p.x, top: p.y }}
              >
                <Dot
                  label={p.name[0]}
                  className={i === selected ? "bg-white ring-4 ring-sky" : "bg-[#c9d6e2]"}
                />
              </button>
            ))
          : null}

        {/* Re-keyed so switching mode replays the journey. */}
        <div key={mode} aria-hidden="true">
          {travellers.map((t, i) => (
            <div
              key={t.name}
              className="mover pointer-events-none"
              style={
                {
                  offsetPath: `path("${t.path}")`,
                  "--from": t.from,
                  "--to": mode === "solo" ? "38%" : t.to,
                  "--delay": `${i * 0.4}s`,
                } as React.CSSProperties
              }
            >
              <Dot label={t.name === "You" ? "" : t.name[0]} className={t.color} />
            </div>
          ))}
        </div>

        <div className="absolute inset-x-0 bottom-0 h-[176px] rounded-t-3xl bg-surface p-5" aria-live="polite">
          {mode === "solo" ? (
            <>
              <p className="text-lg font-bold">{person.name}</p>
              <p className="mt-1 text-sm leading-relaxed text-[#c3cfda]">{person.status}</p>
              <button
                type="button"
                disabled={greeted.includes(person.name)}
                onClick={() => setGreeted((names) => [...names, person.name])}
                className="mt-4 h-12 w-full rounded-full border border-sky text-sm font-bold text-sky transition-colors hover:bg-sky/15 disabled:border-transparent disabled:bg-path-deep disabled:text-white"
              >
                {greeted.includes(person.name) ? "Hello sent" : "Say hello"}
              </button>
            </>
          ) : (
            <ul className="space-y-2.5">
              {group.map((t) => (
                <li key={t.name} className="flex items-center gap-3 text-sm">
                  <span className={`size-3 rounded-full ${t.color}`} />
                  <span className="font-bold">{t.name}</span>
                  <span className="ml-auto text-[#c3cfda] tabular-nums">{t.eta} away</span>
                </li>
              ))}
              <li className="pt-2 text-sm text-[#c3cfda]">Everyone is on the way.</li>
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
