import type { Metadata, Viewport } from "next";
import { Anek_Latin } from "next/font/google";
import "./globals.css";

const anek = Anek_Latin({
  variable: "--font-anek",
  subsets: ["latin"],
  axes: ["wdth"],
});

const title = "Roamr: plan a trip with people going your way";
const description =
  "Plan a trip, find travellers taking the same road, and keep your crew on one map until everyone arrives. Try the demo while we build the app.";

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
