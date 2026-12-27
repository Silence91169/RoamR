import type { Metadata, Viewport } from "next";
import { Anek_Latin } from "next/font/google";
import "./globals.css";

const anek = Anek_Latin({
  variable: "--font-anek",
  subsets: ["latin"],
  axes: ["wdth"],
});

const title = "Roamr: travel together";
const description =
  "See travellers near you on the route, follow your group live on one map, and send an SOS when something goes wrong. Coming to Android and iPhone.";

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : "http://localhost:3000"),
  title: { default: title, template: "%s | Roamr" },
  description,
  openGraph: { title, description, siteName: "Roamr", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${anek.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
