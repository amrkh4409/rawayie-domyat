import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  images: {
    // Uploaded media URLs are served from the backend origin (local storage in
    // dev, S3/Cloudflare R2 on the deployed backend). Allow the backend host,
    // localhost (for <Image> previews in the media pickers), and the Cloudflare
    // R2 public bucket host so library/cover images don't 400.
    remotePatterns: [
      { protocol: "https", hostname: "rawayie-domyat-backend.vercel.app" },
      { protocol: "https", hostname: "*.r2.dev" },
      { protocol: "https", hostname: "pub-94b045f60c684aceaf33eac281b8eb20.r2.dev" },
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "localhost" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "img.youtube.com" },
      { protocol: "https", hostname: "*.googleusercontent.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "lh5.googleusercontent.com" },
      { protocol: "https", hostname: "*.googleapis.com" },
      { protocol: "https", hostname: "upload.wikimedia.org" },
    ],
  },
};

export default withNextIntl(nextConfig);
