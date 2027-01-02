import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { isPage } from "./src/pagePaths.ts";
import { defineConfig } from "vite";
import tailwind from "@tailwindcss/vite";
// Vite has already resolved assets and real HTML pages by this point.
// Handle only unknown navigations that would otherwise fall back to index.html.
function missingPage(server, dev) {
  return () =>
    server.middlewares.use(async (req, res, next) => {
      if (
        req.url !== "/index.html" ||
        !req.originalUrl ||
        !req.headers.accept?.includes("text/html") ||
        isPage(req.originalUrl.split("?", 1)[0], false, dev)
      )
        return next();
      try {
        const { root, build } = server.config;
        const html = dev
          ? await server.transformIndexHtml(
              "/404.html",
              await readFile(resolve(root, "404.html"), "utf8"),
            )
          : await readFile(resolve(root, build.outDir, "404.html"), "utf8");
        res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
        res.end(html);
      } catch (e) {
        next(e);
      }
    });
}

export default defineConfig({
  plugins: [
    tailwind(),
    {
      name: "continua-not-found",
      configureServer(server) {
        return missingPage(server, true);
      },
      configurePreviewServer(server) {
        return missingPage(server, false);
      },
    },
  ],
  // The offline audit builds use their own config. No example rules in the web app.
  define: { __LIVE_GUIDE__: "true" },
  esbuild: { jsx: "automatic" },
  build: {
    target: "es2022",
    rollupOptions: {
      input: [
        "index.html",
        "404.html",
        "programs/lbcc/adn/index.html",
        "programs/lbcc/lvn-rn/index.html",
      ],
    },
  },
});
