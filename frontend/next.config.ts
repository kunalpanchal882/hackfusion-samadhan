import path from "node:path";
import type { NextConfig } from "next";

const API_URL = process.env.API_URL ?? "http://localhost:3001";

const nextConfig: NextConfig = {
  // Keep the mobile Home tab accessible during local testing.
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  // The browser talks to one origin, so session cookies stay first-party.
  rewrites: async () => [
    { source: "/api/v1/:path*", destination: `${API_URL}/api/v1/:path*` },
  ],
  headers: async () => [
    {
      // A new version of the service worker must reach every phone at once.
      source: "/sw.js",
      headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }],
    },
  ],
  experimental: {
    // The assistant may think for longer than the default 30 seconds without sending anything.
    proxyTimeout: 180_000,
  },
  turbopack: {
    // The monorepo root, so lockfiles further up the disk are not picked up.
    root: path.join(__dirname, ".."),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
