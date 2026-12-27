"use client";

import Image from "next/image";
import { useState } from "react";

type Props = {
  src: string;
  alt: string;
  width: number;
  height: number;
  sizes: string;
  className: string;
};

/** Shows the route map in place of a photo that won't load. */
export default function Photo({ alt, ...props }: Props) {
  const [failed, setFailed] = useState(false);

  return (
    <Image
      {...props}
      src={failed ? "/assets/manali-rohtang-small.webp" : props.src}
      alt={failed ? "Relief map of the road from Manali to Rohtang Pass" : alt}
      onError={() => setFailed(true)}
      ref={(image) => {
        // The photo may have failed before React was listening.
        if (image?.complete && image.naturalWidth === 0) setFailed(true);
      }}
    />
  );
}
