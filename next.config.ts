import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  images: {
    // Uploaded media URLs are served from the backend origin (local storage in
    // dev, S3/CDN on the deployed backend). Allow the backend host + localhost
    // so <Image> previews in the media pickers don't 400.
    remotePatterns: [
      { protocol: "https", hostname: "rawayie-domyat-backend.vercel.app" },
      { protocol: "http", hostname: "localhost" },
    ],
  },
};

export default withNextIntl(nextConfig);
