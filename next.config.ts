import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // libSQL usa binarios nativos en local: se cargan desde node_modules en el servidor.
  serverExternalPackages: ["@libsql/client", "libsql"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
