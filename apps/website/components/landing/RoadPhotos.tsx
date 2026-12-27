import Photo from "./Photo";

const BY_SA_4 = { name: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" };
const BY_SA_3 = { name: "CC BY-SA 3.0", url: "https://creativecommons.org/licenses/by-sa/3.0/" };
const commons = "https://commons.wikimedia.org/wiki/File:";

const wide = {
  src: "/assets/road-hairpins.webp",
  width: 1920,
  height: 1081,
  alt: "A pale road loops down a green mountainside under low cloud, past a cluster of parked vehicles, towards the valley",
  caption: "The road from Manali to Rohtang Pass, September 2013.",
  by: "Niranjan Prabhu K",
  page: `${commons}Manali_RohtangPass.jpg`,
  license: BY_SA_4,
};

const small = [
  {
    src: "/assets/manali-valley.webp",
    width: 1280,
    height: 800,
    alt: "Forest and hotels in Manali, with a line of snowy peaks at the end of the valley",
    caption: "Looking up at the Rohtang range from Simsa, Manali, May 2024.",
    by: "Timothy A. Gonsalves",
    page: `${commons}Snow_Rohtang_Range_Manali_May24_A7CR_00128.jpg`,
    license: BY_SA_4,
  },
  {
    src: "/assets/road-jeeps.webp",
    width: 1280,
    height: 852,
    alt: "White jeeps drive round a muddy hairpin bend while a digger works in the middle of it",
    caption: "Jeeps and roadworks on a hairpin, August 2012.",
    by: "Kondephy",
    page: `${commons}Rohtang_white_jeeps.jpg`,
    license: BY_SA_3,
  },
  {
    src: "/assets/road-snow.webp",
    width: 1280,
    height: 960,
    alt: "A wet road curves past a bank of old snow, below a slope streaked with snow and dark rock",
    caption: "Old snow beside the road at Rohtang, 2017.",
    by: "Maxzameer",
    page: `${commons}Rohtang,_Leh%E2%80%93Manali,_Himachal_Pradesh,_India_(2017)_6.jpg`,
    license: BY_SA_4,
  },
];

const link = "underline underline-offset-4 hover:no-underline";

function Caption({ photo }: { photo: typeof wide }) {
  return (
    <figcaption className="mt-3 text-lg leading-snug">
      {photo.caption}{" "}
      <span className="text-base text-ink-soft">
        Photo:{" "}
        <a href={photo.page} className={link}>
          {photo.by}
        </a>
        ,{" "}
        <a href={photo.license.url} className={link}>
          {photo.license.name}
        </a>
        , resized and cropped.
      </span>
    </figcaption>
  );
}

export default function RoadPhotos() {
  return (
    <section aria-labelledby="road" className="relative z-20 bg-white pt-16 lg:pt-28">
      <h2
        id="road"
        className="px-5 text-5xl leading-[0.92] tracking-[-0.01em] lg:px-12 lg:text-[clamp(4rem,6vw,6.5rem)]"
      >
        The same road, for real
      </h2>
      <figure className="mt-8 lg:mt-12">
        <Photo
          src={wide.src}
          alt={wide.alt}
          width={wide.width}
          height={wide.height}
          sizes="100vw"
          className="aspect-[4/3] w-full bg-[#dfe5d6] object-cover object-[60%_80%] lg:aspect-[21/9]"
        />
        <div className="px-5 lg:px-12">
          <Caption photo={wide} />
        </div>
      </figure>
      <div className="mt-12 grid gap-10 px-5 sm:grid-cols-3 sm:gap-6 lg:px-12">
        {small.map((p) => (
          <figure key={p.src}>
            <Photo
              src={p.src}
              alt={p.alt}
              width={p.width}
              height={p.height}
              sizes="(min-width: 640px) 33vw, 100vw"
              className="aspect-[4/3] w-full bg-[#dfe5d6] object-cover"
            />
            <Caption photo={p} />
          </figure>
        ))}
      </div>
    </section>
  );
}
