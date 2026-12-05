/** @type {import('next').NextConfig} */
// Static export so the UI can be served by nginx next to the API (see the live-demos repo).
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
const nextConfig = {
  reactStrictMode: true,
  ...(process.env.STATIC_EXPORT === "1"
    ? { output: "export", trailingSlash: true, basePath, images: { unoptimized: true } }
    : {}),
};

module.exports = nextConfig;
