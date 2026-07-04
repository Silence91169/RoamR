"use client";

import Image from "next/image";

export default function OfflineSection() {
  return (
    <section className="relative w-full h-[100vh] min-h-[600px] flex items-center justify-center text-center bg-[#0C0B0A] text-white mb-6 overflow-hidden">

      {/* Background Image */}
      <div className="absolute inset-0 z-0 opacity-100 pointer-events-none select-none">
        <Image
          src="/assets/offlinesection.png"
          alt="We are building the app India deserves"
          fill
          priority
          className="object-cover object-center w-full h-full"
          sizes="100vw"
        />
        {/* Soft overlay for text readability */}
        <div className="absolute inset-0 bg-black/35 bg-radial-gradient from-transparent to-black/50" />
      </div>

      {/* Centered Content Container */}
      <div className="mx-auto w-full max-w-[1440px] px-6 z-10 relative flex flex-col items-center justify-center">

        {/* Descriptive Text Quote */}
        <p className="text-sm sm:text-md md:text-[18px] text-white/50 font-normal tracking-wide leading-relaxed mb-8 max-w-3xl">
          In a country where a stranger will share their food with you on a train,<br />
          where a chai wala remembers your name,<br />
          where hospitality isn&apos;t a business &mdash; it&apos;s a birthright...
        </p>

        {/* Main Heading */}
        <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-[52px] font-normal tracking-tight text-white leading-snug max-w-3xl">
          We&apos;re building the app<br />India deserves.
        </h2>

      </div>
    </section>
  );
}
