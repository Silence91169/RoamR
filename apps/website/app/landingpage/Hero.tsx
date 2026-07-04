import Image from "next/image";
import Link from "next/link";

export default function Hero() {
  return (
    <section className="relative min-h-screen w-full flex items-center justify-center overflow-hidden pt-28 pb-16 md:pt-36">
      {/* Background Image Container */}
      {/* z-0 ensures it stays above the layout's bg-white, but below z-10 content */}
      <div className="absolute inset-0 z-0 w-full h-full">
        <Image
          src="/assets/herobg.png"
          alt="Travel Landscape Background"
          fill
          priority
          className="object-cover object-center md:object-right-bottom"
          sizes="100vw"
        />
        {/* Subtle overlay for better text contrast */}
        <div className="absolute inset-0 bg-gradient-to-r from-white/40 via-white/10 to-transparent md:bg-none" />
      </div>

      <div className="mx-auto w-full max-w-[1440px] px-4 md:px-8 lg:px-12 z-10 relative flex flex-col md:flex-row items-center justify-between gap-12 md:gap-6">
        {/* Left Column: Content */}
        <div className="flex flex-col max-w-xl md:max-w-2xl w-full text-left relative z-10">
          {/* Brand Watermark / Giant Text */}
          <div className="mb-2 select-none">
            <div className="text-7xl sm:text-8xl md:text-9xl font-black tracking-tight text-[#0F172A] leading-none">
              ROAMR
            </div>
          </div>

          {/* Badges / Category Indicators */}
          <div className="flex items-center gap-4 mb-6 mt-2">
            <span className="text-sm font-semibold tracking-wider text-[#64748B] uppercase">
              Travel App
            </span>
            <span className="inline-flex items-center rounded-full bg-[#EEF2FF] px-4 py-1.5 text-xs font-semibold text-[#6366F1] ring-1 ring-inset ring-[#6366F1]/10">
              Roaming
            </span>
          </div>

          {/* Main Heading */}
          <h1 className="text-5xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-[#0F172A] leading-[1.1] mb-6">
            Travel <br className="hidden sm:inline" />
            Together<span className="text-[#10B981]">.</span>
          </h1>

          {/* Description Paragraph */}
          <p className="text-base sm:text-lg text-[#475569] leading-relaxed mb-8 max-w-md">
            Travel together with your ultimate companion app. Plan trips, share
            real-time locations, coordinate itineraries, and explore the world
            seamlessly with friends.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-wrap items-center gap-4 mb-12">
            <Link
              href="#"
              className="rounded-full bg-[#0F172A] px-7 py-3.5 text-sm font-bold text-white border border-[#0F172A] shadow-[0_4px_0_0_#020617] hover:-translate-y-0.5 hover:shadow-[0_6px_0_0_#020617] active:translate-y-0.5 active:shadow-[0_2px_0_0_#020617] transition-all duration-150"
            >
              Read More
            </Link>
            <Link
              href="#"
              className="rounded-full bg-white px-7 py-3.5 text-sm font-bold text-[#0F172A] border border-[#CBD5E1] shadow-[0_4px_0_0_#E2E8F0] hover:-translate-y-0.5 hover:shadow-[0_6px_0_0_#E2E8F0] active:translate-y-0.5 active:shadow-[0_2px_0_0_#E2E8F0] transition-all duration-150 inline-flex items-center gap-2 group"
            >
              Sign Ups
              <svg
                className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="2"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </Link>
          </div>

          {/* Page Indicator (Carousel indicators) */}
          <div className="flex items-center gap-2 select-none">
            <span className="h-1 w-8 rounded-full bg-[#0F172A] transition-all duration-300" />
            <span className="h-1 w-6 rounded-full bg-[#CBD5E1] transition-all duration-300" />
            <span className="h-1 w-6 rounded-full bg-[#CBD5E1] transition-all duration-300" />
          </div>
        </div>



        {/* Right Column: Phone Mockup */}
        <div className="flex-1 flex justify-center md:justify-end w-full max-w-md md:max-w-none relative z-10">
          <div className="relative w-[280px] h-[560px] sm:w-[320px] sm:h-[640px] md:w-[340px] md:h-[680px] lg:w-[380px] lg:h-[760px] select-none filter drop-shadow-2xl hover:scale-[1.01] transition-transform duration-500">
            <Image
              src="/assets/hero_mobile.png"
              alt="Roamr App Mobile Preview"
              fill
              className="object-contain"
              sizes="(max-w-678px) 280px, (max-w-1024px) 340px, 380px"
              priority
            />
          </div>
        </div>
      </div>
    </section>
  );
}
