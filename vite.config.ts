import { defineConfig } from "vite";

// Vite reads `VITE_`-prefixed variables from `.env` and exposes them via
// `import.meta.env`. See `.env.example` for the required Mapbox access token.
//
// GitHub Pages はプロジェクトサイトを `/<repo>/` 配下に配信するため、
// 本番ビルド時のみベースパスをリポジトリ名に合わせる。開発時は `/`。
export default defineConfig(({ command }) => ({
  base: command === "build" ? "/mapbox-geocoding-v6-features/" : "/",
  server: {
    port: 5173,
    open: true,
  },
}));
