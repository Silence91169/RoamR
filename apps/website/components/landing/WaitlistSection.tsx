import Image from "next/image";
import { waitlistOpen } from "@/lib/waitlist";
import WaitlistForm from "./WaitlistForm";

export default function WaitlistSection() {
  return (
    <section id="waitlist" className="relative overflow-hidden bg-mist">
      <Image
        src="/assets/waitlist.webp"
        alt=""
        fill
        sizes="100vw"
        className="hidden object-cover lg:block"
      />
      <div className="relative mx-auto flex max-w-xl flex-col items-center px-5 py-20 text-center md:py-28">
        <h2 className="text-4xl leading-[1.05] font-extrabold tracking-tight text-balance md:text-5xl">
          Be there for the first trip
        </h2>
        {waitlistOpen ? (
          <>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-ink-soft">
              Roamr is coming to Android and iPhone. Leave your email and we’ll
              tell you when you can try it.
            </p>
            <WaitlistForm />
          </>
        ) : (
          <p className="mt-5 max-w-md text-lg leading-relaxed text-ink-soft">
            Roamr is coming to Android and iPhone. Early access sign-ups open
            here soon.
          </p>
        )}
      </div>
    </section>
  );
}
