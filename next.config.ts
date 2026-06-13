import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["recoil"],
  turbopack: {
    root: process.cwd()
  }
};

export default nextConfig;
