import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [{ source: "/landingpage", destination: "/", permanent: true }];
  },
};

export default nextConfig;
