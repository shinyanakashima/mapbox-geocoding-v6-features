/**
 * エントリポイント。検索 UI と地図を結線する。
 *
 * 検証できる Geocoding v6 機能:
 *  - 順ジオコーディング (forward / 住所検索)
 *  - 逆ジオコーディング (reverse / 地図クリック)
 *  - entrances=true による建物入口取得
 *  - routable_points (経路探索用の点)
 *  - match_code (Smart Address Match / 住所マッチ精度)
 *  - MapLibre GL JS での結果可視化
 *
 * 結果カードでは、各データがどの v6 機能由来かを「機能タグ」で明示する。
 */

import "./style.css";
import { forwardGeocode, reverseGeocode } from "./geocoding.ts";
import { ResultMap } from "./map.ts";
import type {
  GeocodeFeature,
  GeocodeResponse,
  MatchCode,
  MatchConfidence,
} from "./types.ts";

type SearchSource = "forward" | "reverse";

const $ = <T extends HTMLElement>(sel: string): T => {
  const el = document.querySelector<T>(sel);
  if (!el) throw new Error(`要素が見つかりません: ${sel}`);
  return el;
};

const form = $<HTMLFormElement>("#search-form");
const queryInput = $<HTMLInputElement>("#query");
const entrancesInput = $<HTMLInputElement>("#entrances");
const statusEl = $<HTMLDivElement>("#status");
const resultsEl = $<HTMLDivElement>("#results");

const map = new ResultMap($<HTMLDivElement>("#map"));

function setStatus(message: string, kind: "info" | "error" = "info"): void {
  statusEl.textContent = message;
  statusEl.dataset.kind = kind;
}

/** レスポンスを地図とリストへ反映する。 */
function render(res: GeocodeResponse, source: SearchSource): void {
  map.showResults(res.features);
  renderList(res.features, source);
  const api = source === "forward" ? "順ジオコーディング" : "逆ジオコーディング";
  if (res.features.length === 0) {
    setStatus(`${api}: 該当する結果がありませんでした。`, "info");
  } else {
    setStatus(`${api}: ${res.features.length} 件の結果を表示しています。`, "info");
  }
}

const CONFIDENCE_LABEL: Record<MatchConfidence, string> = {
  exact: "完全一致",
  high: "高",
  medium: "中",
  low: "低",
};

/** 機能タグ (どの v6 機能由来かを示す小さなチップ)。 */
function featTag(feature: string, label: string): string {
  return `<span class="feat" data-feat="${feature}">${label}</span>`;
}

/** match_code の内訳を表示する HTML を生成する。 */
function renderMatchCode(mc: MatchCode): string {
  const components: Array<keyof MatchCode> = [
    "address_number",
    "street",
    "postcode",
    "place",
    "region",
    "locality",
    "country",
  ];
  const rows = components
    .filter((k) => mc[k] != null)
    .map((k) => {
      const status = mc[k] as string;
      return `<span class="mc-item" data-status="${status}">${k}: ${status}</span>`;
    })
    .join("");

  return `
    <div class="match-code">
      <div class="mc-head">
        ${featTag("match", "match_code")}
        <span class="mc-confidence" data-confidence="${mc.confidence}">
          信頼度: ${CONFIDENCE_LABEL[mc.confidence] ?? mc.confidence}
        </span>
      </div>
      <div class="mc-grid">${rows}</div>
    </div>`;
}

function renderList(features: GeocodeFeature[], source: SearchSource): void {
  resultsEl.replaceChildren();
  const sourceLabel =
    source === "forward" ? "forward (順)" : "reverse (逆)";

  features.forEach((f, i) => {
    const card = document.createElement("article");
    card.className = "result-card";

    const p = f.properties;
    const entrances = p.entrances ?? [];
    const routable = p.coordinates.routable_points ?? [];

    card.innerHTML = `
      <div class="result-index">${i + 1}</div>
      <div class="result-body">
        <div class="card-tags">
          <span class="feat" data-feat="source">${sourceLabel}</span>
        </div>
        <h3>${esc(p.name)}</h3>
        <p class="addr">${esc(p.full_address ?? p.place_formatted ?? "")}</p>
        <ul class="meta">
          <li><span class="label">種別</span><span class="val">${esc(p.feature_type)}</span>${featTag("base", "基本")}</li>
          <li><span class="label">座標</span><span class="val">${p.coordinates.latitude.toFixed(5)}, ${p.coordinates.longitude.toFixed(5)}</span>${featTag("base", "基本")}</li>
          <li><span class="label">国</span><span class="val">${esc(p.context.country?.country_code?.toUpperCase() ?? "—")}</span>${featTag("context", "context")}</li>
          <li><span class="label">入口</span><span class="val">${entrances.length ? `${entrances.length} 件` : "なし"}</span>${featTag("entrances", "entrances")}</li>
          <li><span class="label">経路点</span><span class="val">${routable.length ? `${routable.length} 件` : "なし"}</span>${featTag("routable", "routable_points")}</li>
        </ul>
        ${p.match_code ? renderMatchCode(p.match_code) : ""}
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
  if (err instanceof Error) {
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
  setStatus("順ジオコーディング中…");
  try {
    const res = await forwardGeocode(query, {
      entrances: entrancesInput.checked,
      limit: 10,
      autocomplete: false,
    });
    render(res, "forward");
  } catch (err) {
    handleError(err);
  }
});

// --- 逆ジオコーディング (地図クリック) ---
map.onClick(async (lng, lat) => {
  setStatus(`逆ジオコーディング中… (${lat.toFixed(5)}, ${lng.toFixed(5)})`);
  try {
    const res = await reverseGeocode(lng, lat, {
      entrances: entrancesInput.checked,
      limit: 1,
    });
    render(res, "reverse");
  } catch (err) {
    handleError(err);
  }
});

setStatus("住所を検索するか、地図をクリックして逆ジオコーディングを試してください。");
