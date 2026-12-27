import Art from "@/components/Art";

export default function SafetySection() {
  return (
    <section
      id="safety"
      className="relative overflow-hidden bg-[#04151b] text-white lg:flex lg:min-h-[90svh] lg:items-center"
    >
      <div className="relative z-10 mx-auto w-full max-w-[1320px] px-5 pt-20 md:px-10 lg:py-24">
        <div className="max-w-2xl lg:max-w-[38%]">
          <h2 className="text-4xl leading-[1.05] font-extrabold tracking-tight md:text-6xl">
            One button when it goes wrong
          </h2>
          <p className="mt-6 text-lg leading-relaxed text-[#d3e0e6]">
            SOS sends your live location to the contacts you trust and to
            travellers nearby.
          </p>
          <p className="mt-4 text-lg leading-relaxed text-[#d3e0e6]">
            If your phone dies, your group still sees where you were last, and
            how long ago.
          </p>
        </div>
      </div>
      <div className="relative lg:absolute lg:inset-0">
        <Art
          desktop={{ src: "/assets/sos.webp", width: 1024, height: 573 }}
          mobile={{ src: "/assets/sos-mobile.webp", width: 580, height: 533 }}
          alt="A phone sending an emergency alert to nearby contacts"
          className="h-auto w-full lg:h-full lg:object-cover lg:object-right"
        />
        <div className="absolute inset-x-0 top-0 h-20 bg-linear-to-b from-[#04151b] to-transparent lg:inset-y-0 lg:right-1/2 lg:h-auto lg:bg-linear-to-r" />
      </div>
    </section>
  );
}
