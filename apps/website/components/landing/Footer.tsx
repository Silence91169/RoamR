import Link from "next/link";

const link = "underline underline-offset-4 hover:no-underline";

export default function Footer() {
  return (
    <footer className="relative z-20 flex flex-col gap-6 bg-white px-5 py-10 text-ink-soft lg:flex-row lg:justify-between lg:px-12">
      <p>
        © 2026 Roamr.{" "}
        <Link href="/privacy" className={link}>
          Privacy
        </Link>
      </p>
      <p className="max-w-[62ch]">
        The map is real, the travellers on it are examples. Roads, water and
        places ©{" "}
        <a href="https://www.openstreetmap.org/copyright" className={link}>
          OpenStreetMap contributors
        </a>
        , from{" "}
        <a href="https://overturemaps.org" className={link}>
          Overture Maps
        </a>
        . Heights from{" "}
        <a href="https://registry.opendata.aws/terrain-tiles/" className={link}>
          Terrain Tiles
        </a>
        .
      </p>
    </footer>
  );
}
