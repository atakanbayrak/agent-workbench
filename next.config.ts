import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Native / Node-only packages used by the local terminal (lib/server/terminal.ts).
  serverExternalPackages: ["node-pty", "ws"],
};

export default nextConfig;
