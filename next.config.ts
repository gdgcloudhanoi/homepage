import createMDX from "@next/mdx";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

import { devfestCloud2026 } from "./content/devfest-cloud-2026";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    // The registration form is a few kilobytes, and nothing else is sent to a Server Action.
    serverActions: { bodySizeLimit: "64kb" },
  },
  // In development Next prints the arguments of Server Actions, which are what people typed into a
  // form, and the address of every request, which can hold a ticket.
  logging: { serverFunctions: false, incomingRequests: { ignore: [/[?&]ticket=/] } },
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Exactly the DevFest 2026 carousel files (host, path and query), nothing else in the bucket.
    remotePatterns: devfestCloud2026.carousel.map((src) => new URL(src)),
    // The files in public/. Not /media: the optimizer's cache would go on serving a photo of the
    // album that has been hidden, because it keeps what it has when the original is gone.
    localPatterns: ["/*", "/photos/*", "/devfest-cloud-2024/**", "/bwai-cloud-2025/**"].map(
      (pathname) => ({ pathname, search: "" }),
    ),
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
