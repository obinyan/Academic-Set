import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Type checking runs first in the build script. This avoids Next's child-process
  // checker, which is restricted in the target Windows build environment.
  typescript: { ignoreBuildErrors: true },
  experimental: { cpus: 1, workerThreads: true },
  // Keep Next's dev badge out of the sidebar (the A-set DEV navigator sits above it).
  devIndicators: { position: "bottom-right" },
};

export default nextConfig;
