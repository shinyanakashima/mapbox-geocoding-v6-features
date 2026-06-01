# mapbox-geocoding-v6-features

Mapbox Geocoding v6 API の機能強化を検証するためのサンプルプロジェクトです。

主に以下を確認します。

- Geocoding v6 API の基本動作
- 住所検索・逆ジオコーディング
- 対応国・住所カバレッジ拡大の確認
- `entrances=true` による建物入口情報の取得
- MapLibre GL JS での検索結果可視化

## 技術スタック

- [Vite](https://vitejs.dev/) + TypeScript
- [MapLibre GL JS](https://maplibre.org/) (ベースタイルは OpenStreetMap ラスタ)
- Mapbox Geocoding v6 API (`/search/geocode/v6`)

## セットアップ

1. 依存関係をインストールします。

   ```bash
   npm install
   ```

2. Mapbox の公開アクセストークン (`pk.` で始まる文字列) を用意し、`.env` を作成します。

   ```bash
   cp .env.example .env
   # .env を編集して VITE_MAPBOX_TOKEN を設定
   ```

   トークンは [Mapbox のアクセストークン管理画面](https://account.mapbox.com/access-tokens/)から取得できます。

3. 開発サーバーを起動します。

   ```bash
   npm run dev
   ```

   ブラウザで `http://localhost:5173` が開きます。

## 使い方

- **住所検索 (順ジオコーディング)**: 左側のフォームに住所や地名を入力して「検索」。
- **逆ジオコーディング**: 地図上の任意の地点をクリックすると、その座標の住所を取得します。
- **国フィルタ**: `jp,us` のようにカンマ区切りの ISO 3166-1 alpha-2 を指定して対応国・カバレッジを確認できます。
- **建物入口**: 「建物入口情報を取得 (entrances=true)」を有効にすると、対応データがある住所で入口 (緑のドット) を地図に表示します。
- 結果カードには種別・座標・国・入口数・経路点数が表示されます。カードをクリックするとその地点へズームします。

## スクリプト

| コマンド             | 説明                         |
| -------------------- | ---------------------------- |
| `npm run dev`        | 開発サーバーを起動           |
| `npm run build`      | 型チェック後に本番ビルド     |
| `npm run preview`    | ビルド成果物をプレビュー     |
| `npm run typecheck`  | 型チェックのみ実行           |

## ディレクトリ構成

```
.
├── index.html            # エントリ HTML
├── src/
│   ├── main.ts           # UI 結線 (検索フォーム・地図クリック)
│   ├── geocoding.ts      # Geocoding v6 API クライアント (forward / reverse)
│   ├── map.ts            # MapLibre GL JS 地図と結果可視化
│   ├── types.ts          # v6 レスポンスの型定義
│   └── style.css         # スタイル
├── .env.example          # 環境変数テンプレート
├── vite.config.ts
└── tsconfig.json
```

## メモ

- 地図のベースタイルは OpenStreetMap のラスタタイルを利用しているため、Mapbox スタイルへのアクセス権は不要です (必要なのは Geocoding 用トークンのみ)。
- `entrances` や `routable_points` は対応データのある住所でのみ返ります。返らない場合は結果カードに「なし」と表示されます。
