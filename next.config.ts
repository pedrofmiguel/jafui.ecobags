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
    // Every resized copy that expires sends the resizer back to Supabase for
    // the full original, and Supabase bills that download (cached egress).
    // The default keeps copies 4 hours. A photo never changes at its address
    // (each upload gets a new path), so a month is safe.
    minimumCacheTTL: 2678400,
    // Each width is a separate copy, and a separate download of the
    // original. The default list also has 750, 1080 and 3840; the nearest
    // remaining width looks the same, and nothing here needs a 4K photo.
    deviceSizes: [640, 828, 1200, 1920, 2048],
  },
};

export default nextConfig;
