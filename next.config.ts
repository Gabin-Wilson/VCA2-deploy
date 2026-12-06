import type { NextConfig } from "next";

import { LEGACY_ACCOUNT_REDIRECTS } from "./src/lib/config/accounts";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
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
