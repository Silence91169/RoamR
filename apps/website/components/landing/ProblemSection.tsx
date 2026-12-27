import Art from "@/components/Art";

const problems = [
  ["You got lost.", "No signal, no map, and no one to ask."],
  ["You felt unsafe.", "Alone on an empty road, and no one knew where you were."],
  ["You couldn’t find your people.", "A scattered group, no plan, and missed moments."],
  ["You travelled alone.", "Not by choice, but because there was no other way."],
];

export default function ProblemSection() {
  return (
    <section className="relative overflow-hidden bg-[#05080a] text-white lg:flex lg:min-h-[90svh] lg:items-center">
      <div className="relative z-10 mx-auto w-full max-w-[1320px] px-5 pt-20 md:px-10 lg:py-24">
        <h2 className="sr-only">Why we’re building Roamr</h2>
        <dl className="max-w-xl space-y-9">
          {problems.map(([title, text]) => (
            <div key={title}>
              <dt className="text-3xl font-bold tracking-tight md:text-4xl">{title}</dt>
              <dd className="mt-2 text-lg leading-relaxed text-[#c3cfda]">{text}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="relative -mt-8 lg:absolute lg:inset-0 lg:mt-0">
        <Art
          desktop={{ src: "/assets/problem.webp", width: 1024, height: 529 }}
          mobile={{ src: "/assets/problem-mobile.webp", width: 544, height: 469 }}
          alt="A traveller alone on a dark, wet road, looking back over their shoulder"
          className="h-auto w-full lg:h-full lg:object-cover lg:object-right"
        />
        <div className="absolute inset-x-0 top-0 h-24 bg-linear-to-b from-[#05080a] to-transparent lg:inset-y-0 lg:right-1/3 lg:h-auto lg:bg-linear-to-r" />
      </div>
    </section>
  );
}
