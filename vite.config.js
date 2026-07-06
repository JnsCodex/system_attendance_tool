import { defineConfig } from "vite";

export default defineConfig({
  root: ".",
  publicDir: "src/recursos/imagenes",
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
  server: {
    port: 5173,
  },
});
