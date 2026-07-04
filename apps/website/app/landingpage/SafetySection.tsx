"use client";

import Image from "next/image";
import Link from "next/link";

export default function SafetySection() {
  return (
    <section className="relative w-full h-[100vh] min-h-[650px] flex items-center bg-[#05070F] text-white overflow-hidden">
      {/* Background Image spanning full width and height */}
      <div className="absolute inset-0 z-0 opacity-100 pointer-events-none select-none">
        <Image
          src="/assets/safteybg.jpeg"
          alt="Safety Background Glow and Device Mockup"
          fill
          priority
          className="object-cover object-center lg:object-right-center w-full h-full"
          sizes="100vw"
        />
        {/* Subtle dark overlays to blend the section edges smoothly */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#05070F] via-transparent to-[#05070F]/20" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#05070F] via-transparent to-transparent md:w-[40%]" />
      </div>

      {/* Content Container */}
      <div className="mx-auto w-full max-w-[1440px] px-6 md:px-12 lg:px-20 z-10 relative">
        <div className="max-w-[480px] md:max-w-[550px] flex flex-col items-start text-left">

          {/* Support System Badge */}
          <span className="inline-flex items-center rounded-full bg-[#06241e] border border-[#10B981]/20 px-4 py-2 text-xs font-bold text-[#10B981] uppercase tracking-wider mb-6">
            Support System
          </span>

          {/* Heading */}
          <h2 className="text-5xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-white leading-none mb-6">
            SOS Safety
          </h2>

          {/* Description Text */}
          <p className="text-sm sm:text-base md:text-lg text-slate-300 leading-relaxed mb-8 font-medium">
            SOS safety is a critical feature that triggers immediate notifications to your
            trusted contacts, sharing your live location and status when you need help most.
            Stay secure and connected on every adventure.
          </p>

          {/* Learn More Button */}
          <Link
            href="#"
            className="rounded-full bg-gradient-to-r from-[#00C6FF] to-[#0072FF] hover:scale-[1.02] active:scale-[0.98] px-9 py-4 text-sm md:text-base font-bold text-white shadow-[0_0_30px_rgba(0,198,255,0.35)] hover:shadow-[0_0_40px_rgba(0,198,255,0.5)] transition-all duration-300"
          >
            Learn More
          </Link>
        </div>
      </div>
    </section>
  );
}
