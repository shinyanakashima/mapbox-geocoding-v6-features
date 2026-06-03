/**
 * Mapbox Geocoding v6 のレスポンス型定義。
 *
 * v6 は GeoJSON FeatureCollection を返す。各 Feature の `properties` に
 * 住所・座標・コンテキスト情報が格納される。
 * 仕様: https://docs.mapbox.com/api/search/geocoding-v6/
 */

/** v6 がサポートする住所種別 (feature_type)。 */
export type GeocodeFeatureType =
  | "country"
  | "region"
  | "postcode"
  | "district"
  | "place"
  | "locality"
  | "neighborhood"
  | "street"
  | "block"
  | "address"
  | "secondary_address";

/** 経路探索や入口に使える代表点。 */
export interface RoutablePoint {
  name: string;
  longitude: number;
  latitude: number;
}

/**
 * 建物の入口情報 (`entrances=true` 指定時に address feature へ付与される)。
 * 仕様上は将来拡張されうるため任意プロパティとして緩く受ける。
 */
export interface Entrance {
  longitude: number;
  latitude: number;
  /** 入口種別 (例: "main", "service") が返ることがある。 */
  type?: string;
  [key: string]: unknown;
}

export interface GeocodeCoordinates {
  longitude: number;
  latitude: number;
  /** 住所のドアに最も近い、経路探索用の点。 */
  routable_points?: RoutablePoint[];
}

/** context 内の各階層 (place / region / country など) を表す。 */
export interface GeocodeContextItem {
  id?: string;
  name?: string;
  /** country の場合のみ ISO 3166-1 alpha-2。 */
  country_code?: string;
  country_code_alpha_3?: string;
  /** region の場合の ISO 3166-2 など。 */
  region_code?: string;
  [key: string]: unknown;
}

export type GeocodeContext = Partial<
  Record<GeocodeFeatureType, GeocodeContextItem>
>;

export interface GeocodeProperties {
  mapbox_id: string;
  feature_type: GeocodeFeatureType;
  /** 完全な住所文字列 (例: "1600 Pennsylvania Ave NW, Washington, DC 20500, United States")。 */
  full_address?: string;
  name: string;
  name_preferred?: string;
  place_formatted?: string;
  coordinates: GeocodeCoordinates;
  context: GeocodeContext;
  /** `entrances=true` 指定かつデータがある場合に返る建物入口の配列。 */
  entrances?: Entrance[];
  /**
   * 住所マッチの精度 (Smart Address Match)。forward の address feature で返る。
   * 各コンポーネントが入力とどう一致したか、および総合 confidence を示す。
   */
  match_code?: MatchCode;
}

/** match_code の各コンポーネントが取りうる一致状態。 */
export type MatchComponentStatus =
  | "matched"
  | "unmatched"
  | "not_applicable"
  | "inferred"
  | "plausible";

/** match_code の総合信頼度。 */
export type MatchConfidence = "exact" | "high" | "medium" | "low";

export interface MatchCode {
  confidence: MatchConfidence;
  address_number?: MatchComponentStatus;
  street?: MatchComponentStatus;
  postcode?: MatchComponentStatus;
  place?: MatchComponentStatus;
  region?: MatchComponentStatus;
  locality?: MatchComponentStatus;
  country?: MatchComponentStatus;
}

export interface GeocodeFeature {
  type: "Feature";
  id: string;
  geometry: {
    type: "Point";
    coordinates: [number, number];
  };
  properties: GeocodeProperties;
}

export interface GeocodeResponse {
  type: "FeatureCollection";
  features: GeocodeFeature[];
  attribution: string;
}
