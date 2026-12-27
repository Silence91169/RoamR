import { getImageProps } from "next/image";

type Props = {
  desktop: { src: string; width: number; height: number };
  mobile: { src: string; width: number; height: number };
  alt?: string;
  className?: string;
  eager?: boolean;
};

/** One picture, two crops: phones never download the wide desktop image. */
export default function Art({ desktop, mobile, alt = "", className, eager }: Props) {
  const wide = getImageProps({ ...desktop, alt, sizes: "100vw" }).props;
  const { srcSet, ...narrow } = getImageProps({
    ...mobile,
    alt,
    sizes: "100vw",
    loading: eager ? "eager" : "lazy",
    fetchPriority: eager ? "high" : undefined,
  }).props;
  return (
    <picture>
      <source media="(min-width: 1024px)" srcSet={wide.srcSet} sizes="100vw" />
      <source srcSet={srcSet} sizes="100vw" />
      <img {...narrow} alt={alt} className={className} />
    </picture>
  );
}
