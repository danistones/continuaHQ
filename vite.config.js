import { defineConfig } from "vite";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  plugins: [tailwind()],
  esbuild: { jsx: "automatic" },
  build: {
    target: "es2022",
    rollupOptions: {
      input: ["index.html", "programs/lbcc/adn/index.html"],
    },
  },
});
