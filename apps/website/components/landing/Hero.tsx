import Art from "@/components/Art";

export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-[#eff1f7] lg:flex lg:min-h-[min(100svh,860px)] lg:items-center">
      <div className="relative z-10 mx-auto w-full max-w-[1320px] px-5 pt-28 md:px-10 lg:py-32">
        <h1 className="text-[clamp(3.4rem,8.5vw,7.75rem)] leading-[0.92] font-extrabold tracking-[-0.045em]">
          Travel
          <br />
          together.
        </h1>
        <p className="mt-6 max-w-[27rem] lg:max-w-[20rem] xl:max-w-[27rem] text-lg leading-relaxed text-ink-soft md:text-xl">
          Roamr is a map with people on it. Find travellers heading your way, or
          keep your whole group in sight from the first turn to the last.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a
            href="#waitlist"
            className="rounded-full bg-trail px-7 py-4 font-bold transition-colors hover:bg-[#ff8155]"
          >
            Get early access
          </a>
          <a
            href="#modes"
            className="rounded-full bg-white px-7 py-4 font-bold transition-colors hover:bg-mist"
          >
            Try the map
          </a>
        </div>
      </div>
      <div className="relative -mt-6 lg:absolute lg:inset-0 lg:mt-0">
        <Art
          eager
          desktop={{ src: "/assets/hero.webp", width: 2200, height: 1248 }}
          mobile={{ src: "/assets/hero-mobile.webp", width: 1100, height: 1027 }}
          alt="A glowing trail winding up a mountain, with travellers pinned along it"
          className="h-auto w-full lg:h-full lg:object-cover lg:object-right-bottom"
        />
        <div className="absolute inset-x-0 top-0 h-28 bg-linear-to-b from-[#eff1f7] to-transparent lg:hidden" />
      </div>
    </section>
  );
}
