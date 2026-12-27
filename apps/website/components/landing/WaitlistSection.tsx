import { waitlistOpen } from "@/lib/waitlist";
import WaitlistForm from "./WaitlistForm";

export default function WaitlistSection() {
  return (
    <section id="waitlist" className="relative z-20 bg-trail px-5 py-20 lg:px-12 lg:py-32">
      <h2 className="max-w-[14ch] text-6xl leading-[0.88] tracking-[-0.015em] lg:text-[clamp(6rem,9vw,10rem)]">
        We’re building the app India deserves
      </h2>
      <p className="mt-7 max-w-[44ch] text-xl leading-snug lg:text-2xl lg:leading-snug">
        {waitlistOpen
          ? "It isn’t out yet. Leave your email and we’ll write when you can try it on Android or iPhone."
          : "It isn’t out yet. Sign-ups for early access open here soon."}
      </p>
      {waitlistOpen ? <WaitlistForm /> : null}
    </section>
  );
}
