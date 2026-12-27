import Image from "next/image";
import FirstRelease from "@/components/landing/FirstRelease";
import Footer from "@/components/landing/Footer";
import Journey from "@/components/landing/Journey";
import RoadPhotos from "@/components/landing/RoadPhotos";
import WaitlistSection from "@/components/landing/WaitlistSection";
import { DEMO_URL, primary } from "@/lib/demo";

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
            <Image src="/assets/logo.svg" alt="" width={32} height={36} className="h-9 w-auto" />
            <span className="text-2xl font-semibold">Roamr</span>
          </header>
          <div className="py-12 lg:my-auto lg:py-0">
            <h1 className="text-[clamp(3.5rem,17vw,6rem)] leading-[0.86] tracking-[-0.02em] lg:text-[clamp(4.5rem,7.2vw,8.5rem)]">
              Plan a trip with people going your way
            </h1>
            <p className="mt-6 max-w-[38ch] text-xl leading-snug text-ink-soft lg:text-2xl lg:leading-snug">
              Find travellers taking the same road, and keep your crew on one
              map until everyone arrives. We’re building the app now, and the
              demo is ready to try.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={DEMO_URL} className={primary}>
                Try the demo
              </a>
              <a
                href="#waitlist"
                className="rounded-md border-2 border-night px-6 pt-3.5 pb-3 text-lg leading-none font-semibold transition-colors hover:bg-night hover:text-white"
              >
                Get early access
              </a>
            </div>
            <p className="mt-8 text-lg text-ink-soft">
              Scroll to drive from Manali to Rohtang Pass.
            </p>
          </div>
        </Journey>
        <RoadPhotos />
        <FirstRelease />
        <WaitlistSection />
      </main>
      <Footer />
    </>
  );
}
