/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Mapbox public access token (pk.*). Required for Geocoding v6 requests. */
  readonly VITE_MAPBOX_TOKEN: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
