# Slate Errors - 番号から引ける、HTTP エラーの黒板

<!-- tech-stack:start (auto-generated) -->
<p align="center">
  <img src="https://img.shields.io/badge/Astro-BC52EE?style=for-the-badge&logo=astro&logoColor=white" alt="Astro">
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS">
</p>
<!-- tech-stack:end -->

画面に出た番号から、意味・原因・直し方を日本語で調べられるサイトです。放課後の黒板で、HTTPエラーを学び直す。

**開く**: https://riumu.net/slate-errors/

> エラーは間違いではない、発見である。

<p align="center">
  <img src="docs/images/home.jpg" alt="入口。黒板に題字と検索の欄、チョークで描いた夕方の学校がある" width="66%">
  <img src="docs/images/page.jpg" alt="502 のページ。番号の横に破れたメモの絵、下に意味と、ページを見ていて出た人がすることが黒板に書かれている" width="24%">
</p>

## できること

- 1xx〜5xx の 62 件を、1 つの番号に 1 ページで解説。教室・職員室・校庭・プール・渡り廊下のたとえで読めます
- 番号の色と黒板の絵が、場所ごとに変わります。403・404・418・500・502・503 には、たとえに合わせた絵があります（絵は `src/components/ui/Chalk.astro`）
- どのページの黒板にも、意味の 1 文と「ページを見ていて出たら」すること、直し方の手順へのリンクを置いています
- 番号でも言葉でも引けます（「502」「つながらない」「権限なし」など）。検索は、どのページの上の帯からも開けます
- 番号ごとに、本物の形のやり取りの例（301 の `Location`、401 の `WWW-Authenticate` など）と、見る所を 1 行で載せています
- サーバーの処理が無い静的なページで、スクリプトが動かなくても読めます

## ローカル開発

```bash
pnpm install
pnpm dev              # http://localhost:4321/slate-errors/
pnpm build            # 本番ビルド (astro check + astro build)
pnpm preview          # 本番想定の base path でプレビュー
pnpm test             # Vitest (lib + content schema)
pnpm check            # astro check (型 / コンテンツ整合性)
pnpm check:content    # MDX フロントマター検証 (重複コード / 孤立 related 検出)
```

Node.js は `>=22.23.4` が必要です。パッケージマネージャは pnpm。

## コンテンツの追加・編集

### 既存ページを直す

1. `src/content/errors/<code>.mdx` を編集する
2. `pnpm dev` でプレビュー、`pnpm check:content` で整合性確認
3. コミット (Conventional Commits 推奨: `content: ...`)

### 新しいエラーページを追加する

1. `src/content/errors/_TEMPLATE.mdx` をコピーして `<code>.mdx` を作成
2. フロントマター必須項目 (`code` / `name` / `nameJa` / `category` / `summary` / `synonyms` 等) を埋める。4xx・5xx には `visitor`（ページを見ていて出た人がすること）も書く
3. 本文の 3 つの章 (何が起きたのか / 黒板からのひとこと / 解決への歩み) を書き、`src/lib/examples.ts` にその番号のやり取りの例を足す
4. `popular: true` を付けるとトップページの「よく訪ねられる番号」に出る
5. `related: [400, 500]` で関連エラーを相互リンク
6. `pnpm check:content` で重複コード・孤立 related が無いか確認
7. `pnpm test` と `pnpm build` で、例の抜けが無いことと、全ページが作られることを確認

詳しい執筆ガイド: [`docs/CONTENT_GUIDE.md`](docs/CONTENT_GUIDE.md)

## デプロイ (riumu.net)

`portal/` が、[riumu.net](https://riumu.net/) に置く頁をまとめて組み立てます。入口・運営者・お問い合わせ・プライバシーポリシーと、`/slate-errors/` の下に Slate Errors の全頁、`/anchor-ports/` に [Anchor Ports](https://github.com/torifo/anchor-ports) が入ります。Anchor Ports は隣のフォルダーに置いて `npm install` しておきます。

```bash
python3 portal/build.py                      # portal/site/ に組み立て、リンク切れも確かめる
python3 portal/build.py --auto               # 解説の頁と Anchor Ports に AdSense の自動広告のスクリプトを入れる
DEPLOY_HOST=<ssh の名前> portal/deploy.sh     # 組み立てて送る
```

サーバーでは `portal/deploy/compose.yml` の nginx が、送った頁を配ります。`compose.yml` は `/home/ubuntu/Web/riumu-root/` に、`default.conf` はその中の `conf/` に置き、`.env` に `LETSENCRYPT_EMAIL` を書きます。

以前の公開先 https://torifo.github.io/slate-errors/ は、`main` への push のたびに `.github/workflows/deploy.yml` が、riumu.net の同じ頁への転送に置き換えます。

## 詳細ドキュメント

- 設計仕様: [`docs/superpowers/specs/2026-05-13-slate-errors-design.md`](docs/superpowers/specs/2026-05-13-slate-errors-design.md)
- 実装計画: [`docs/superpowers/plans/2026-05-13-slate-errors.md`](docs/superpowers/plans/2026-05-13-slate-errors.md)
- コンテンツ執筆ガイド: [`docs/CONTENT_GUIDE.md`](docs/CONTENT_GUIDE.md)
- コンテンツ進捗管理: [`docs/CONTENT_PROGRESS.md`](docs/CONTENT_PROGRESS.md)

## 技術スタック

| 領域 | 技術 |
| --- | --- |
| フレームワーク | [Astro 7](https://astro.build/) (静的生成 / Content Collections) |
| コンテンツ | MDX (`@astrojs/mdx`) |
| スタイル | Tailwind CSS v4 (`@tailwindcss/vite`) + カスタム黒板テーマ |
| 検索 | [Fuse.js](https://fusejs.io/) (クライアントサイド、ビルド時 `search-index.json` 生成) |
| サイトマップ | `@astrojs/sitemap` |
| テスト | [Vitest 5](https://vitest.dev/) |
| 型・整合性 | TypeScript 6 / `astro check` / 自作 `check:content` |
| 配信 | nginx（riumu.net）。以前の GitHub Pages は転送だけ |
| フォント | Finger Paint / Kiwi Maru (Google Fonts)。入口の双子サイトの札だけ JetBrains Mono / Pirata One |

## ライセンス

© 2026 torifo. All rights reserved.

無断での利用・改変・再配布はできません。利用したいときはご相談ください。
