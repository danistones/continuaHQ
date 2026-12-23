import { defineConfig } from "vite";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  plugins: [tailwind()],
  // The offline audit builds use their own config. No example rules in the web app.
  define: { __LIVE_GUIDE__: "true" },
  esbuild: { jsx: "automatic" },
  build: {
    target: "es2022",
    rollupOptions: {
      output: {
        // Tesseract resolves the model by language code inside langPath.
        assetFileNames: ({ names }) =>
          names.some((n) => n.endsWith("eng.traineddata.gz"))
            ? "assets/ocr-[hash]/eng.traineddata.gz"
            : "assets/[name]-[hash][extname]",
      },
      input: ["index.html", "programs/lbcc/adn/index.html"],
    },
  },
});
