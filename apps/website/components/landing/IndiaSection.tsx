import Art from "@/components/Art";

export default function IndiaSection() {
  return (
    <section className="relative flex min-h-[86svh] items-end overflow-hidden bg-night text-white">
      <div className="absolute inset-0">
        <Art
          desktop={{ src: "/assets/india.webp", width: 2000, height: 858 }}
          mobile={{ src: "/assets/india-mobile.webp", width: 1000, height: 932 }}
          alt="Backwaters, a city seafront, a hill fort and desert camels in evening light"
          className="absolute inset-0 size-full object-cover"
        />
        <div className="absolute inset-0 bg-linear-to-t from-night/95 via-night/65 via-45% to-transparent to-85%" />
      </div>
      <div className="relative mx-auto w-full max-w-[1320px] px-5 pt-72 pb-16 md:px-10 md:pb-24">
        <h2 className="max-w-3xl text-4xl leading-[1.05] font-extrabold tracking-tight text-balance md:text-7xl">
          We’re building the app India deserves
        </h2>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed md:text-xl">
          In a country where a stranger will share their food with you on a
          train, where a chai wala remembers your name, hospitality isn’t a
          business. It’s a birthright.
        </p>
      </div>
    </section>
  );
}
