import { defineConfig } from "vite";

export default defineConfig({
  server: { port: 3050, open: false },
  build: { outDir: "dist", sourcemap: true },
});
