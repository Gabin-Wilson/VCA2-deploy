import type { NextConfig } from "next";

import { LEGACY_ACCOUNT_REDIRECTS } from "./src/lib/config/accounts";
import { CACHE_PROFILES } from "./src/lib/config/cache";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Lifetimes of the cached course and library reads (ADR 0021).
  cacheLife: CACHE_PROFILES,
  // Old /prof links keep working (bookmarks, mails sent before the rename).
  async redirects() {
    return LEGACY_ACCOUNT_REDIRECTS.map((route) => ({ ...route, permanent: true }));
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
