import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const apiOrigin =
  process.env.WEBSITE_API_PROXY_TARGET ??
  process.env.BACKOFFICE_API_PROXY_TARGET ??
  "http://127.0.0.1:8000";

const nextConfig = {
  experimental: {
    externalDir: true,
  },
  turbopack: {
    root: path.resolve(__dirname, "../.."),
  },
  async rewrites() {
    return [
      {
        source: "/api/customer/chat/:path*",
        destination: `${apiOrigin}/customer/chat/:path*`,
      },
      {
        source: "/api/telemetry/:path*",
        destination: `${apiOrigin}/telemetry/:path*`,
      },
      {
        source: "/api/registrations/:path*",
        destination: `${apiOrigin}/registrations/:path*`,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "source.unsplash.com",
      },
    ],
  },
};

export default nextConfig;
