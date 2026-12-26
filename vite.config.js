import { readFile } from "node:fs/promises";
import { isPage } from "./src/pagePaths.ts";
import { defineConfig } from "vite";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  plugins: [
    tailwind(),
    {
      name: "continua-not-found",
      configureServer(server) {
        return () =>
          server.middlewares.use(async (req, res, next) => {
            if (!req.url || !req.headers.accept?.includes("text/html"))
              return next();
            const path = new URL(req.url, "http://localhost").pathname;
            if (path !== "/index.html") return next();
            const url = req.originalUrl;
            if (
              !url ||
              isPage(new URL(url, "http://localhost").pathname, false, true)
            )
              return next();
            try {
              const html = await server.transformIndexHtml(
                "/404.html",
                await readFile("404.html", "utf8"),
              );
              res.writeHead(404, {
                "Content-Type": "text/html; charset=utf-8",
              });
              res.end(html);
            } catch (e) {
              next(e);
            }
          });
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
