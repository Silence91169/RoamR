import type { Metadata, Viewport } from "next";
import "./globals.css";
import { WEB_APP_URL } from "@/lib/web-app";

const title = "Roamr: plan a trip with people going your way";
const description =
  `Plan a trip, find travellers taking the same road, and keep your crew on one map until everyone arrives. ${WEB_APP_URL ? "Open the web app or try the demo." : "Try the demo while we build the app."}`;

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
    <html lang="en" className="antialiased">
      <body>{children}</body>
    </html>
  );
}
