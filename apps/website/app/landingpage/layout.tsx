// import Navbar from "@/components/Navbar";

export default function LandingPageLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-screen flex flex-col w-full bg-white overflow-x-hidden">
      {/* <Navbar /> */}
      <main className="flex-1 w-full">{children}</main>
    </div>
  );
}
