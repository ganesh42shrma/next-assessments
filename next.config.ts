import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PDFKit is dynamically imported, so no special config needed
  // The dynamic import ensures it's not bundled and can access its font files
  turbopack: {},
};

export default nextConfig;
