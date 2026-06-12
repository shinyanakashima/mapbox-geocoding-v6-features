/**
 * MapLibre GL JS による地図表示と検索結果の可視化。
 *
 * ベースタイルは国土地理院（GSI）の標準地図 / シームレス空中写真を使用し、
 * コントロールで切り替えられる。いずれも API キー不要のため、必要な認証は
 * Geocoding 用の Mapbox トークンのみ。
 */

import maplibregl, { type LngLatLike, type StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { GeocodeFeature } from "./types.ts";

const GSI_ATTRIBUTION =
  '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">国土地理院</a>';

/** 地理院タイル（標準地図＝std / シームレス空中写真＝seamlessphoto）。 */
const GSI_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    gsi_std: {
      type: "raster",
      tiles: ["https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png"],
      tileSize: 256,
      maxzoom: 18,
      attribution: GSI_ATTRIBUTION,
    },
    gsi_photo: {
      type: "raster",
      tiles: [
        "https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg",
      ],
      tileSize: 256,
      maxzoom: 18,
      attribution: GSI_ATTRIBUTION,
    },
  },
  layers: [
    { id: "gsi_std", type: "raster", source: "gsi_std" },
    {
      id: "gsi_photo",
      type: "raster",
      source: "gsi_photo",
      layout: { visibility: "none" },
    },
  ],
};

type BaseLayer = "std" | "photo";

/** 標準地図 / 衛星写真を切り替えるカスタムコントロール。 */
class BaseLayerControl implements maplibregl.IControl {
  private container!: HTMLElement;

  constructor(private readonly onChange: (layer: BaseLayer) => void) {}

  onAdd(): HTMLElement {
    this.container = document.createElement("div");
    this.container.className = "maplibregl-ctrl maplibregl-ctrl-group base-switch";

    const make = (layer: BaseLayer, label: string, active: boolean) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = label;
      btn.dataset.layer = layer;
      if (active) btn.classList.add("active");
      btn.addEventListener("click", () => {
        for (const b of this.container.querySelectorAll("button")) {
          b.classList.toggle("active", b === btn);
        }
        this.onChange(layer);
      });
      this.container.appendChild(btn);
    };

    make("std", "標準", true);
    make("photo", "衛星", false);
    return this.container;
  }

  onRemove(): void {
    this.container.remove();
  }
}

export class ResultMap {
  private readonly map: maplibregl.Map;
  private markers: maplibregl.Marker[] = [];
  private clickHandler?: (lng: number, lat: number) => void;

  constructor(container: HTMLElement, center: LngLatLike = [139.767, 35.681]) {
    this.map = new maplibregl.Map({
      container,
      style: GSI_STYLE,
      center,
      zoom: 9,
    });
    this.map.addControl(new maplibregl.NavigationControl(), "top-right");
    this.map.addControl(new maplibregl.ScaleControl());
    this.map.addControl(
      new BaseLayerControl((layer) => this.setBaseLayer(layer)),
      "top-left",
    );

    // 地図クリックで逆ジオコーディングをトリガーできるようにする。
    this.map.on("click", (e) => {
      this.clickHandler?.(e.lngLat.lng, e.lngLat.lat);
    });
  }

  /** ベースレイヤ（標準地図 / 衛星写真）を切り替える。 */
  private setBaseLayer(layer: BaseLayer): void {
    this.map.setLayoutProperty(
      "gsi_std",
      "visibility",
      layer === "std" ? "visible" : "none",
    );
    this.map.setLayoutProperty(
      "gsi_photo",
      "visibility",
      layer === "photo" ? "visible" : "none",
    );
  }

  /** 地図クリック時のコールバックを登録する。 */
  onClick(handler: (lng: number, lat: number) => void): void {
    this.clickHandler = handler;
  }

  /** 既存マーカーをすべて削除する。 */
  clearMarkers(): void {
    for (const m of this.markers) m.remove();
    this.markers = [];
  }

  /**
   * 検索結果 (複数 feature) をマーカー表示し、全体が収まるよう地図を調整する。
   * 各住所の入口 (entrances) と routable_points も補助マーカーとして描画する。
   */
  showResults(features: GeocodeFeature[]): void {
    this.clearMarkers();
    if (features.length === 0) return;

    const bounds = new maplibregl.LngLatBounds();

    features.forEach((feature, index) => {
      const { longitude, latitude, routable_points } =
        feature.properties.coordinates;
      const label = feature.properties.full_address ?? feature.properties.name;

      const popup = new maplibregl.Popup({ offset: 24 }).setHTML(
        `<strong>${escapeHtml(feature.properties.name)}</strong><br>` +
          `<span class="popup-addr">${escapeHtml(label)}</span><br>` +
          `<span class="popup-meta">${feature.properties.feature_type} · ` +
          `${latitude.toFixed(5)}, ${longitude.toFixed(5)}</span>`,
      );

      const marker = new maplibregl.Marker({ color: index === 0 ? "#e4572e" : "#4a6fa5" })
        .setLngLat([longitude, latitude])
        .setPopup(popup)
        .addTo(this.map);
      this.markers.push(marker);
      bounds.extend([longitude, latitude]);

      // 建物入口 (entrances=true で取得できた場合)。
      for (const ent of feature.properties.entrances ?? []) {
        const el = dotElement("#2e9e5b", "入口");
        const em = new maplibregl.Marker({ element: el })
          .setLngLat([ent.longitude, ent.latitude])
          .setPopup(
            new maplibregl.Popup({ offset: 12 }).setHTML(
              `入口${ent.type ? ` (${escapeHtml(ent.type)})` : ""}`,
            ),
          )
          .addTo(this.map);
        this.markers.push(em);
        bounds.extend([ent.longitude, ent.latitude]);
      }

      // 経路探索用の代表点。
      for (const rp of routable_points ?? []) {
        const el = dotElement("#d4a017", "経路点");
        const rm = new maplibregl.Marker({ element: el })
          .setLngLat([rp.longitude, rp.latitude])
          .addTo(this.map);
        this.markers.push(rm);
        bounds.extend([rp.longitude, rp.latitude]);
      }
    });

    if (features.length === 1 && this.markers.length === 1) {
      this.map.flyTo({ center: bounds.getCenter(), zoom: 15 });
    } else {
      this.map.fitBounds(bounds, { padding: 80, maxZoom: 16 });
    }
  }
}

/** 小さな丸マーカー用の DOM 要素を生成する。 */
function dotElement(color: string, title: string): HTMLElement {
  const el = document.createElement("div");
  el.className = "dot-marker";
  el.style.background = color;
  el.title = title;
  return el;
}

function escapeHtml(s: string): string {
  return s.replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c] ?? c,
  );
}
