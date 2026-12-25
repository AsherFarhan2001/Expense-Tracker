import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // PGlite loads its WASM/data files from node_modules at runtime; bundling breaks that.
  serverExternalPackages: ["@electric-sql/pglite"],
  partialPrefetching: true,
  // The PIN screen is gone; keep open tabs and bookmarks on it working.
  async redirects() {
    return [{ source: "/unlock", destination: "/", permanent: false }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
