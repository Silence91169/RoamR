import Image from "next/image";
import Footer from "@/components/landing/Footer";
import Journey from "@/components/landing/Journey";
import WaitlistSection from "@/components/landing/WaitlistSection";

export default function Home() {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:bg-white focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <main id="main">
        <Journey>
          <header className="flex items-center gap-2">
            <Image src="/assets/logo.webp" alt="" width={31} height={36} className="h-9 w-auto" />
            <span className="text-2xl font-semibold">Roamr</span>
          </header>
          <div className="py-12 lg:my-auto lg:py-0">
            <h1 className="text-[clamp(4.5rem,22vw,8rem)] leading-[0.82] tracking-[-0.02em] lg:text-[clamp(6rem,11.5vw,12rem)]">
              Travel together
            </h1>
            <p className="mt-7 max-w-[34ch] text-xl leading-snug text-ink-soft lg:text-2xl lg:leading-snug">
              Roamr is a map that shows the people on it. This is the road from
              Manali to Rohtang Pass. Scroll to drive it.
            </p>
            <a
              href="#waitlist"
              className="mt-8 inline-block rounded-md bg-night px-6 pt-4 pb-3.5 text-lg leading-none font-semibold text-white transition-colors hover:bg-[#2b3a48]"
            >
              Get early access
            </a>
          </div>
        </Journey>
        <WaitlistSection />
      </main>
      <Footer />
    </>
  );
}
