import { fileURLToPath } from "node:url";

import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";

export default defineConfig(({ command }) => ({
  server: { host: "::", port: 8080 },
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    dedupe: [
      "react",
      "react-dom",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "@tanstack/react-query",
      "@tanstack/query-core",
    ],
  },
  plugins: [
    tailwindcss(),
    tsConfigPaths({ projects: ["./tsconfig.json"] }),
    tanstackStart({
      // Files under a `server/` folder (and `server-only` imports) never reach the browser bundle.
      importProtection: {
        behavior: "error",
        client: { files: ["**/server/**"], specifiers: ["server-only"] },
      },
      // src/server.ts wraps the SSR handler to render a friendly error page.
      server: { entry: "server" },
    }),
    // Production server build. Nitro detects the host it runs on: on Vercel it emits
    // `.vercel/output` (picked up automatically); anywhere else it falls back to a
    // Cloudflare Worker in `.output/` (deploy with `npx wrangler deploy`).
    ...(command === "build"
      ? [
          nitro({
            defaultPreset: "cloudflare-module",
            cloudflare: { wrangler: { name: "pgabrielsw-blind-rank-anime-opinions" } },
          }),
        ]
      : []),
    viteReact(),
  ],
}));
