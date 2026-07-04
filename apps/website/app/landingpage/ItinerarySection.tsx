"use client";

import Image from "next/image";
import Link from "next/link";

export default function ItinerarySection() {
  return (
    <section className="relative w-full py-20 md:py-28 bg-gradient-to-br from-[#05070F] via-[#090D1A] to-[#05070F] text-white overflow-hidden border-t border-slate-900/60">
      {/* Decorative ambient background glows */}
      <div className="absolute top-[20%] left-[-10%] w-[40%] h-[40%] bg-[#00F2FE]/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#0072FF]/5 rounded-full blur-3xl pointer-events-none" />

      <div className="mx-auto w-full max-w-[1440px] px-6 md:px-12 lg:px-20 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Column: Content */}
          <div className="lg:col-span-5 flex flex-col items-start text-left">
            {/* Outline Badge */}
            <span className="inline-flex items-center rounded-full border border-[#00C6FF]/30 bg-[#00C6FF]/10 px-4 py-1.5 text-xs font-bold text-[#00C6FF] uppercase tracking-wider mb-6">
              Smart Planning
            </span>

            {/* Heading */}
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight mb-6">
              Collaborative Trips
            </h2>

            {/* Description */}
            <p className="text-base text-slate-300 leading-relaxed mb-8 max-w-md font-medium">
              Plan together in real-time. Sync flight schedules, coordinate hotel bookings,
              and share a live checklist to ensure everyone is aligned and nothing gets left behind.
            </p>

            {/* Buttons */}
            <div className="flex items-center gap-4">
              <Link
                href="#"
                className="rounded-full bg-gradient-to-r from-[#00C6FF] to-[#0072FF] hover:scale-[1.02] active:scale-[0.98] px-8 py-3.5 text-sm font-bold text-white shadow-[0_0_30px_rgba(0,198,255,0.25)] hover:shadow-[0_0_40px_rgba(0,198,255,0.4)] transition-all duration-200"
              >
                Create a Trip
              </Link>
              <Link
                href="#"
                className="w-12 h-12 rounded-full border border-slate-800 bg-slate-900/60 hover:bg-slate-900/80 flex items-center justify-center text-slate-300 hover:scale-105 active:scale-95 transition-all duration-150"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="2.5"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                </svg>
              </Link>
            </div>
          </div>

          {/* Right Column: Graphic Mockup */}
          <div className="lg:col-span-7 flex justify-center lg:justify-end w-full">
            <div className="relative w-full max-w-[540px] aspect-square rounded-[2rem] overflow-hidden shadow-[0_20px_50px_rgba(0,198,255,0.12)] border border-slate-800/80 group hover:shadow-[0_30px_70px_rgba(0,198,255,0.2)] transition-all duration-500 hover:scale-[1.005]">
              <Image
                src="/assets/itinerary.png"
                alt="Roamr Itinerary Planning Mockup"
                fill
                priority
                className="object-cover object-center group-hover:scale-105 transition-transform duration-700"
                sizes="(max-w-768px) 100vw, 540px"
              />
              {/* Soft overlay gradient on image bottom to blend */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent pointer-events-none" />
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
