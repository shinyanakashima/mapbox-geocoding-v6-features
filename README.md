# mapbox-geocoding-v6-features

Mapbox Geocoding v6 API の機能強化を検証するためのサンプルプロジェクトです。

主に以下を確認します。

- Geocoding v6 API の基本動作
- 住所検索・逆ジオコーディング
- 対応国・住所カバレッジ拡大の確認
- `entrances=true` による建物入口情報の取得
- MapLibre GL JS での検索結果可視化

## 技術スタック

- [Vite](https://vitejs.dev/) + TypeScript (パッケージマネージャ: pnpm)
- [MapLibre GL JS](https://maplibre.org/) (ベースタイルは国土地理院の標準地図 / シームレス空中写真)
- Mapbox Geocoding v6 API (`/search/geocode/v6`)

## セットアップ

1. 依存関係をインストールします（パッケージマネージャは pnpm）。

   ```bash
   pnpm install
   ```

2. Mapbox の公開アクセストークン (`pk.` で始まる文字列) を用意し、`.env` を作成します。

   ```bash
   cp .env.example .env
   # .env を編集して VITE_MAPBOX_TOKEN を設定
   ```

   トークンは [Mapbox のアクセストークン管理画面](https://account.mapbox.com/access-tokens/)から取得できます。

3. 開発サーバーを起動します。

   ```bash
   pnpm dev
   ```

   ブラウザで `http://localhost:5173` が開きます。

## 使い方

- **住所検索 (順ジオコーディング)**: 左側のフォームに住所や地名を入力して「検索」。
- **逆ジオコーディング**: 地図上の任意の地点をクリックすると、その座標の住所を取得します。
- **建物入口**: 「建物入口情報を取得 (entrances=true)」を有効にすると、対応データがある住所で入口 (緑のドット) を地図に表示します。
- **マッチ精度 (match_code)**: forward の住所結果に、総合信頼度とコンポーネント別の一致状態を表示します。
- **地図の背景切替**: 左上のコントロールで「標準」(地理院標準地図) と「衛星」(シームレス空中写真) を切り替えられます。
- 結果カードには種別・座標・国・入口数・経路点数が表示され、各データの由来となる v6 機能をタグで示します。カードをクリックするとその地点へズームします。

## スクリプト

| コマンド          | 説明                     |
| ----------------- | ------------------------ |
| `pnpm dev`        | 開発サーバーを起動       |
| `pnpm build`      | 型チェック後に本番ビルド |
| `pnpm preview`    | ビルド成果物をプレビュー |
| `pnpm typecheck`  | 型チェックのみ実行       |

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

- 地図のベースタイルは国土地理院 (GSI) の標準地図・シームレス空中写真を利用しており、API キーは不要です (必要なのは Geocoding 用の Mapbox トークンのみ)。出典: 国土地理院。
- `entrances` や `routable_points` は対応データのある住所でのみ返ります。返らない場合は結果カードに「なし」と表示されます。
