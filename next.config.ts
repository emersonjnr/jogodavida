import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Os testes e2e usam uma pasta de build separada (.next-e2e), para poderem
  // rodar mesmo com o `npm run dev` aberto (o Next só permite um por pasta).
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  cacheComponents: true,
  partialPrefetching: true,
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
