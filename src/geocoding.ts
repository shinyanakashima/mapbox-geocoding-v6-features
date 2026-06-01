/**
 * Mapbox Geocoding v6 API クライアント。
 *
 * - forward:  住所・地名 → 座標 (順ジオコーディング)
 * - reverse:  座標 → 住所 (逆ジオコーディング)
 *
 * v6 のエンドポイントは `/search/geocode/v6/{forward|reverse}`。
 * 仕様: https://docs.mapbox.com/api/search/geocoding-v6/
 */

import type { GeocodeFeatureType, GeocodeResponse } from "./types.ts";

const BASE_URL = "https://api.mapbox.com/search/geocode/v6";

const token = import.meta.env.VITE_MAPBOX_TOKEN;

if (!token || token.startsWith("pk.your_")) {
  console.warn(
    "[geocoding] VITE_MAPBOX_TOKEN が未設定です。`.env` にトークンを設定してください。",
  );
}

/** forward / reverse 共通のオプション。 */
export interface CommonOptions {
  /** 結果を絞り込む国コード (ISO 3166-1 alpha-2, 例: ["jp", "us"])。 */
  country?: string[];
  /** 結果を絞り込む住所種別。 */
  types?: GeocodeFeatureType[];
  /** 結果言語 (IETF タグ, 例: "ja", "en")。 */
  language?: string;
  /** 取得件数 (1-10)。reverse は通常 1。 */
  limit?: number;
  /**
   * `true` で建物入口情報を取得する (v6 の機能強化ポイント)。
   * 対応データがある住所でのみ `properties.entrances` が返る。
   */
  entrances?: boolean;
  /** 国境などの世界観 (例: "us", "jp", "cn")。 */
  worldview?: string;
}

export interface ForwardOptions extends CommonOptions {
  /** 近接バイアスをかける中心座標 [lng, lat]。"ip" も可。 */
  proximity?: [number, number] | "ip";
  /** 結果を矩形に限定 [minLng, minLat, maxLng, maxLat]。 */
  bbox?: [number, number, number, number];
  /** オートコンプリート用途。住所単体検索では false 推奨。 */
  autocomplete?: boolean;
}

export type ReverseOptions = CommonOptions;

class GeocodingError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "GeocodingError";
  }
}

function appendCommon(params: URLSearchParams, opts: CommonOptions): void {
  if (opts.country?.length) params.set("country", opts.country.join(","));
  if (opts.types?.length) params.set("types", opts.types.join(","));
  if (opts.language) params.set("language", opts.language);
  if (opts.limit != null) params.set("limit", String(opts.limit));
  if (opts.entrances) params.set("entrances", "true");
  if (opts.worldview) params.set("worldview", opts.worldview);
}

async function request(url: URL): Promise<GeocodeResponse> {
  const res = await fetch(url.toString());
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = (await res.json()) as { message?: string };
      if (body.message) detail = body.message;
    } catch {
      /* レスポンスが JSON でない場合は statusText を使う */
    }
    throw new GeocodingError(
      `Geocoding v6 リクエスト失敗 (${res.status}): ${detail}`,
      res.status,
    );
  }
  return (await res.json()) as GeocodeResponse;
}

/**
 * 順ジオコーディング: 住所・地名の文字列から候補を検索する。
 */
export async function forwardGeocode(
  query: string,
  opts: ForwardOptions = {},
): Promise<GeocodeResponse> {
  const trimmed = query.trim();
  if (!trimmed) {
    throw new Error("検索クエリが空です。");
  }

  const url = new URL(`${BASE_URL}/forward`);
  const p = url.searchParams;
  p.set("q", trimmed);
  p.set("access_token", token);
  appendCommon(p, opts);

  if (opts.proximity) {
    p.set(
      "proximity",
      opts.proximity === "ip"
        ? "ip"
        : `${opts.proximity[0]},${opts.proximity[1]}`,
    );
  }
  if (opts.bbox) p.set("bbox", opts.bbox.join(","));
  if (opts.autocomplete != null) {
    p.set("autocomplete", String(opts.autocomplete));
  }

  return request(url);
}

/**
 * 逆ジオコーディング: 座標から住所を取得する。
 */
export async function reverseGeocode(
  longitude: number,
  latitude: number,
  opts: ReverseOptions = {},
): Promise<GeocodeResponse> {
  const url = new URL(`${BASE_URL}/reverse`);
  const p = url.searchParams;
  p.set("longitude", String(longitude));
  p.set("latitude", String(latitude));
  p.set("access_token", token);
  appendCommon(p, opts);

  return request(url);
}

export { GeocodingError };
