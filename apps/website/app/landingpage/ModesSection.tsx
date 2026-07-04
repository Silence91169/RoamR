import Image from "next/image";
import Link from "next/link";

export default function ModesSection() {
  return (
    <section className="relative w-full bg-white py-8 md:py-16 overflow-hidden border-t border-slate-100">
      <div className="mx-auto w-full max-w-[1460px] px-4 md:px-8 lg:px-12">
        {/* Desktop Layout (Hidden on Mobile, Displayed on md and up) */}
        <div className="hidden md:block relative aspect-[16/9] w-full overflow-hidden rounded-3xl shadow-xl border border-slate-100">
          <Image
            src="/assets/modes.jpeg"
            alt="Roamr Core Modes Preview"
            fill
            priority
            className="object-cover object-center"
            sizes="100vw"
          />

          {/* Two Core Modes Text Overlay */}
          <div className="absolute top-[8%] left-[51%] w-[42%] z-10 flex flex-col justify-center">
            <h2 className="text-3xl lg:text-4xl xl:text-5xl font-extrabold tracking-tight text-[#0F172A] leading-tight mb-4">
              Two Core Modes
            </h2>
            <p className="text-sm lg:text-base text-[#475569] leading-relaxed mb-6 lg:mb-8">
              Two core modes for travel maps, designed to keep you on the right path.
              Get the most out of every journey with automated route updates, group
              check-ins, and customizable alerts. Stay connected with your friends
              and travel groups.
            </p>
            <div className="flex items-center gap-4">
              <Link
                href="#"
                className="rounded-full bg-[#0F172A] px-6 py-2.5 text-xs lg:text-sm font-bold text-white border border-[#0F172A] shadow-[0_3px_0_0_#020617] hover:-translate-y-0.5 hover:shadow-[0_5px_0_0_#020617] active:translate-y-0.5 active:shadow-[0_1px_0_0_#020617] transition-all duration-150"
              >
                Learn More
              </Link>
              <Link
                href="#"
                className="rounded-full bg-white px-6 py-2.5 text-xs lg:text-sm font-bold text-[#0F172A] border border-[#CBD5E1] shadow-[0_3px_0_0_#E2E8F0] hover:-translate-y-0.5 hover:shadow-[0_5px_0_0_#E2E8F0] active:translate-y-0.5 active:shadow-[0_1px_0_0_#E2E8F0] transition-all duration-150"
              >
                Get more
              </Link>
            </div>
          </div>

          {/* Group Mode Tablet Card Overlay */}
          <div className="absolute bottom-[0%] left-[52%] w-[25%] z-10 flex flex-col pr-4">
            <h3 className="text-lg pl-4 lg:text-xl xl:text-xl font-bold text-[#0F172A] mb-1.5 lg:mb-2">
              Group Mode
            </h3>
            <p className="text-[6px] pl-4 lg:text-xs xl:text-sm text-[#475569] leading-normal lg:leading-relaxed">
              Get travelling with your group. Connect with multiple members,
              share live locations on the map, and coordinate arrivals in real time.
            </p>
          </div>
        </div>

        {/* Mobile Layout (Stacked and optimized for readability) */}
        <div className="flex md:hidden flex-col gap-16 w-full">
          {/* Two Core Modes Block */}
          <div className="flex flex-col">
            <h2 className="text-3xl font-extrabold tracking-tight text-[#0F172A] mb-3">
              Two Core Modes
            </h2>
            <p className="text-base text-[#475569] leading-relaxed mb-6">
              Two core modes for travel maps, designed to keep you on the right path.
              Get the most out of every journey with automated route updates, group
              check-ins, and customizable alerts.
            </p>
            <div className="flex gap-4">
              <Link
                href="#"
                className="rounded-full bg-[#0F172A] px-5 py-2.5 text-sm font-bold text-white border border-[#0F172A] shadow-[0_3px_0_0_#020617] hover:-translate-y-0.5 hover:shadow-[0_5px_0_0_#020617] active:translate-y-0.5 active:shadow-[0_1px_0_0_#020617] transition-all duration-150"
              >
                Learn More
              </Link>
              <Link
                href="#"
                className="rounded-full bg-white px-5 py-2.5 text-sm font-bold text-[#0F172A] border border-[#CBD5E1] shadow-[0_3px_0_0_#E2E8F0] hover:-translate-y-0.5 hover:shadow-[0_5px_0_0_#E2E8F0] active:translate-y-0.5 active:shadow-[0_1px_0_0_#E2E8F0] transition-all duration-150"
              >
                Get more
              </Link>
            </div>
          </div>

          {/* Graphic Image */}
          <div className="relative w-full aspect-[16/10] rounded-2xl overflow-hidden shadow-lg border border-slate-100">
            <Image
              src="/assets/modes.jpeg"
              alt="Roamr Core Modes Preview"
              fill
              className="object-cover object-center"
              sizes="(max-w-768px) 100vw"
            />
          </div>

          {/* Group Mode Block */}
          <div className="bg-[#F8FAFC] rounded-2xl p-6 border border-slate-100 shadow-sm">
            <h3 className="text-10xl font-bold text-[#0F172A] mb-2">
              Group Mode
            </h3>
            <p className="text-sm text-[#475569] leading-relaxed">
              Get travelling with your group. Connect with multiple members,
              share live locations on the map, and coordinate arrivals in real time.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
