import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    "better-sqlite3",
    "tesseract.js",
    "pdf-parse",
    "mammoth",
    "xlsx",
    "ws",
  ],
};

export default nextConfig;
