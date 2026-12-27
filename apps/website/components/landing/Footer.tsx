import Image from "next/image";
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-[#04151b] text-white">
      <Image
        src="/assets/footer.webp"
        alt="Five phones showing trips, maps and travel photos in Roamr"
        width={1044}
        height={324}
        sizes="(min-width: 768px) 100vw, 210vw"
        className="h-64 w-full object-cover object-[62%_50%] md:h-auto md:max-h-[420px]"
      />
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-x-8 gap-y-3 px-5 py-8 text-[#c3cfda] md:px-10">
        <p>© 2026 Roamr.</p>
        <Link href="/privacy" className="py-2 underline underline-offset-4 hover:text-white">
          Privacy
        </Link>
      </div>
    </footer>
  );
}
