/**
 * エントリポイント。検索 UI と地図を結線する。
 *
 * 検証できる機能:
 *  - 順ジオコーディング (住所検索)
 *  - 逆ジオコーディング (地図クリック)
 *  - 国フィルタによる対応国・カバレッジ確認
 *  - entrances=true による建物入口取得
 *  - MapLibre GL JS での結果可視化
 */

import "./style.css";
import { forwardGeocode, reverseGeocode, GeocodingError } from "./geocoding.ts";
import { ResultMap } from "./map.ts";
import type { GeocodeFeature, GeocodeResponse } from "./types.ts";

const $ = <T extends HTMLElement>(sel: string): T => {
  const el = document.querySelector<T>(sel);
  if (!el) throw new Error(`要素が見つかりません: ${sel}`);
  return el;
};

const form = $<HTMLFormElement>("#search-form");
const queryInput = $<HTMLInputElement>("#query");
const countryInput = $<HTMLInputElement>("#country");
const languageInput = $<HTMLInputElement>("#language");
const entrancesInput = $<HTMLInputElement>("#entrances");
const statusEl = $<HTMLDivElement>("#status");
const resultsEl = $<HTMLDivElement>("#results");

const map = new ResultMap($<HTMLDivElement>("#map"));

/** 入力欄のカンマ区切り国コードを配列へ変換する。 */
function parseCountries(value: string): string[] | undefined {
  const list = value
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return list.length ? list : undefined;
}

function setStatus(message: string, kind: "info" | "error" = "info"): void {
  statusEl.textContent = message;
  statusEl.dataset.kind = kind;
}

/** レスポンスを地図とリストへ反映する。 */
function render(res: GeocodeResponse): void {
  map.showResults(res.features);
  renderList(res.features);
  if (res.features.length === 0) {
    setStatus("該当する結果がありませんでした。", "info");
  } else {
    setStatus(`${res.features.length} 件の結果を表示しています。`, "info");
  }
}

function renderList(features: GeocodeFeature[]): void {
  resultsEl.replaceChildren();
  features.forEach((f, i) => {
    const card = document.createElement("article");
    card.className = "result-card";

    const entrances = f.properties.entrances ?? [];
    const routable = f.properties.coordinates.routable_points ?? [];

    card.innerHTML = `
      <div class="result-index">${i + 1}</div>
      <div class="result-body">
        <h3>${esc(f.properties.name)}</h3>
        <p class="addr">${esc(f.properties.full_address ?? f.properties.place_formatted ?? "")}</p>
        <ul class="meta">
          <li><span>種別</span>${esc(f.properties.feature_type)}</li>
          <li><span>座標</span>${f.properties.coordinates.latitude.toFixed(5)}, ${f.properties.coordinates.longitude.toFixed(5)}</li>
          <li><span>国</span>${esc(f.properties.context.country?.country_code?.toUpperCase() ?? "—")}</li>
          <li><span>入口</span>${entrances.length ? `${entrances.length} 件` : "なし"}</li>
          <li><span>経路点</span>${routable.length ? `${routable.length} 件` : "なし"}</li>
        </ul>
      </div>`;

    card.addEventListener("click", () => map.showResults([f]));
    resultsEl.appendChild(card);
  });
}

function esc(s: string): string {
  const div = document.createElement("div");
  div.textContent = s;
  return div.innerHTML;
}

function handleError(err: unknown): void {
  if (err instanceof GeocodingError) {
    setStatus(err.message, "error");
  } else if (err instanceof Error) {
    setStatus(err.message, "error");
  } else {
    setStatus("不明なエラーが発生しました。", "error");
  }
  console.error(err);
}

// --- 順ジオコーディング (フォーム送信) ---
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const query = queryInput.value;
  if (!query.trim()) {
    setStatus("検索ワードを入力してください。", "error");
    return;
  }
  setStatus("検索中…");
  try {
    const res = await forwardGeocode(query, {
      country: parseCountries(countryInput.value),
      language: languageInput.value.trim() || undefined,
      entrances: entrancesInput.checked,
      limit: 10,
      autocomplete: false,
    });
    render(res);
  } catch (err) {
    handleError(err);
  }
});

// --- 逆ジオコーディング (地図クリック) ---
map.onClick(async (lng, lat) => {
  setStatus(`逆ジオコーディング中… (${lat.toFixed(5)}, ${lng.toFixed(5)})`);
  try {
    const res = await reverseGeocode(lng, lat, {
      language: languageInput.value.trim() || undefined,
      entrances: entrancesInput.checked,
      limit: 1,
    });
    render(res);
  } catch (err) {
    handleError(err);
  }
});

setStatus("住所を検索するか、地図をクリックして逆ジオコーディングを試してください。");
