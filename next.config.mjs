/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ["192.168.0.108", "localhost", "127.0.0.1"],
  // The Next.js issue badge is a viewport overlay, not part of the page footer.
  // Hide it so it does not float over the page while scrolling.
  devIndicators: false,
};

export default nextConfig;
