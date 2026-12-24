import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A stray package-lock.json in the home folder made Next pick ~ as the workspace root,
  // and the dev watcher then crawled the whole home directory. Pin it to this project.
  turbopack: { root: __dirname },
};

export default nextConfig;
