# 補助金情報

中小企業・個人事業主向けの補助金・助成金情報を、登録条件に基づいて確認するWeb・iOS対応システムです。

## 構成

- `ios/`: SwiftUI iOSアプリ（iOS 16以降）
- `web/`: レスポンシブWebアプリ・PWA
- `supabase/migrations/`: PostgreSQLスキーマ、RLS、seed、条件照合関数
- `supabase/functions/api/`: 指定APIを提供するSupabase Edge Function
- `batch/`: クロール・条件照合バッチのNode.jsクライアントとロジックテスト
- `web-demo/`: 初期UIプロトタイプ
- `DEPLOYMENT.md`: 本番導入手順

## すぐに試す

正式Web版: https://subsidy-info.netlify.app

管理画面UIモック: https://subsidy-info.netlify.app/admin-demo

### Windows

ローカル確認用Webアプリは `web` フォルダにあります。

```bash
cd web
node serve.mjs
```

`http://127.0.0.1:4174` をEdgeまたはChromeで開きます。

環境変数を設定せずに起動した場合はデモモードになり、`demo@example.com` / `password` で利用できます。本番URLはSupabaseへ接続済みです。

### iOS

1. Macで `ios/SubsidyInfo.xcodeproj` を開きます。
2. SigningのTeamを選択します。
3. iPhone Simulatorで実行します。
4. `demo@example.com` / `password` でログインします。

初期設定はデモモードです。seedデータ、条件設定、通知履歴、公式URLリンクをSupabaseなしで確認できます。

認証トークンはiOS Keychainに保存します。設定画面の通知ON/OFFは端末に保存され、アプリ再起動後も維持されます。

## Web完成版

- 本番URL: https://subsidy-info.netlify.app
- GitHub: https://github.com/nagamori55hiro-maker/subsidy-info
- PC向けサイドバーレイアウト
- スマートフォン向け下部タブ
- メール認証、新規登録、継続ログイン
- ホームダッシュボード
- 補助金検索、地域絞り込み、並び替え
- 補助金詳細、公式URL
- 条件の追加、編集、削除
- 条件一致通知、未読管理
- プロフィールと通知設定
- PWAインストール、オフライン用アプリシェル
- デモ/Supabase接続切り替え

WebとiOSへ同じSupabaseプロジェクトを設定すると、同一アカウントの条件と通知を共有できます。

## Supabase接続

1. Supabaseプロジェクトを作成します。
2. SQL Editorで `supabase/migrations/202606060001_initial_schema.sql` を実行します。
3. `supabase/migrations/202606060002_seed.sql` を実行します。
4. `supabase/migrations/202606060003_shared_preferences.sql` を実行します。
5. `supabase/functions/api` を `api` という名前でデプロイします。
6. WebとXcodeへ接続情報を設定します。

Supabase Authのメール確認を有効にしている場合、新規登録後に確認メールを開いてからログインしてください。開発中に即時ログインを試す場合は、Supabase Dashboardでメール確認を一時的に無効化します。

```text
USE_DEMO_DATA = NO
SUPABASE_URL = https://YOUR_PROJECT.supabase.co
SUPABASE_ANON_KEY = YOUR_ANON_KEY
```

Edge FunctionにはSupabaseが自動提供する `SUPABASE_URL`、`SUPABASE_ANON_KEY`、`SUPABASE_SERVICE_ROLE_KEY` に加え、バッチ保護用のsecretを設定します。

```bash
supabase secrets set BATCH_SECRET=replace-with-a-long-random-value
supabase secrets set ALLOWED_ORIGINS=https://your-web-domain.example
supabase functions deploy api --no-verify-jwt
```

`--no-verify-jwt` はログイン前の `/auth/signup` と `/auth/login` を同じFunctionで扱うために必要です。認証必須ルートはFunction内でJWTを検証します。

## バッチ

Node.js 24以降が必要です。

```bash
cd batch
npm test

SUPABASE_URL=https://YOUR_PROJECT.supabase.co \
SUPABASE_ANON_KEY=YOUR_ANON_KEY \
BATCH_SECRET=YOUR_BATCH_SECRET \
npm run crawl

SUPABASE_URL=https://YOUR_PROJECT.supabase.co \
SUPABASE_ANON_KEY=YOUR_ANON_KEY \
BATCH_SECRET=YOUR_BATCH_SECRET \
npm run match
```

`crawl` はMVP用seedクロールを実行します。実サイトごとのparserは `batch/src/crawl-subsidies.mjs` の取得部分をsource type別adapterに置き換えて拡張できます。

`.github/workflows/subsidy-batch.yml` は6時間ごとにクロールと条件照合を実行します。GitHubリポジトリのActions secretsに `SUPABASE_URL`、`SUPABASE_ANON_KEY`、`BATCH_SECRET` を登録すると有効になります。

## API

Edge FunctionのベースURL:

```text
https://nqdyyawhlobacwkbuqre.supabase.co/functions/v1/api
```

実装済みルート:

- `POST /auth/signup`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `GET|PUT /me`
- `GET|POST /conditions`
- `PUT|DELETE /conditions/{id}`
- `GET /subsidies`
- `GET /subsidies/{id}`
- `GET /notifications`
- `PUT /notifications/{id}/read`
- `POST /batch/crawl-subsidies`
- `POST /batch/match-user-conditions`

## 現在の範囲

アプリ内通知履歴までを実装しています。Push通知、課金、AIチャット、申請書作成は含みません。`summary` と通知テンプレートはPhase 2のAI要約を差し込める構造です。

## 完了チェック

- ユーザー登録、メールログイン、ログアウト
- 都道府県、市区町村、業種、複数キーワードの登録・編集・削除
- 新着、締切間近、条件一致のホーム表示
- 補助金一覧、検索、詳細、公式URLリンク
- 指定フォーマットの通知履歴と既読管理
- `content_hash` と `(user_id, subsidy_id)` による重複防止
- seedデータによるSupabase未接続時の一連の動作
- 有効な情報源を対象とするクロールバッチと条件照合バッチ
- GitHub Actionsによる6時間ごとの監視実行テンプレート
- Web・iOS間の共通アカウントとデータ共有
- WebのPWAインストールとレスポンシブ表示

自動テストは、ハッシュ、条件照合、通知文、APIルート、DB、RLS、Web画面契約、PWA、Web共通ロジックを検証します。詳細は `DEPLOYMENT.md` を参照してください。iOSの実ビルドにはmacOSとXcodeが必要です。
