import Image from "next/image";

export default function PlanningSection() {
  return (
    <section id="planning" className="bg-white py-20 md:py-28">
      <div className="mx-auto grid max-w-[1120px] items-center gap-12 px-5 md:grid-cols-2 md:gap-20 md:px-10">
        <Image
          src="/assets/planning.webp"
          alt="A shared Goa trip in Roamr, with flights, hotel and a group checklist"
          width={1024}
          height={1024}
          sizes="(min-width: 1120px) 500px, (min-width: 768px) 45vw, 92vw"
          className="h-auto w-full rounded-3xl md:order-2"
        />
        <div>
          <h2 className="text-4xl leading-[1.05] font-extrabold tracking-tight md:text-6xl">
            Plan it in one place
          </h2>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-ink-soft">
            Draw the route, share it with the group, and keep the flights, the
            hotel and the packing list where everyone can see them.
          </p>
        </div>
      </div>
    </section>
  );
}
