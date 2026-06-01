import { defineConfig } from "vite";

// Vite reads `VITE_`-prefixed variables from `.env` and exposes them via
// `import.meta.env`. See `.env.example` for the required Mapbox access token.
export default defineConfig({
  server: {
    port: 5173,
    open: true,
  },
});
