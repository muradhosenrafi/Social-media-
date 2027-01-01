import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

/** @type {import('next').NextConfig} */
const nextConfig = (phase) => ({
  // Keep production builds from replacing files used by the dev server.
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next" : ".next-build",
  allowedDevOrigins: ["192.168.0.108", "localhost", "127.0.0.1"],
  experimental: { cpus: 1 },
  // The Next.js issue badge is a viewport overlay, not part of the page footer.
  // Hide it so it does not float over the page while scrolling.
  devIndicators: false,
});

export default nextConfig;
