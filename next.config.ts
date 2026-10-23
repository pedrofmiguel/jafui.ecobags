import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Product and coleção photos are uploaded straight from a phone, several
    // MB each. Optimised, a 250px card loads a resized WebP of a few dozen KB
    // instead of the original: the front page went from 26 MB of images to
    // a fraction of it. Both Supabase projects (dev and prod) serve their
    // public storage from this path; any other host is refused.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};

export default nextConfig;
