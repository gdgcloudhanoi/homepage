import createMDX from "@next/mdx";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

import { devfestCloud2026 } from "./content/devfest-cloud-2026";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Exactly the DevFest 2026 carousel files (host, path and query), nothing else in the bucket.
    remotePatterns: devfestCloud2026.carousel.map((src) => new URL(src)),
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

// Plugin names as strings: Turbopack can't take plugin functions.
const withMDX = createMDX({
  options: { remarkPlugins: ["remark-gfm"] },
});

const withNextIntl = createNextIntlPlugin();

export default withNextIntl(withMDX(nextConfig));
