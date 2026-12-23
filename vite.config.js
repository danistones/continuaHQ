import { defineConfig } from "vite";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  plugins: [tailwind()],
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
