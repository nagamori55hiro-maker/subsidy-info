# 本番導入ガイド

## システム構成

```mermaid
flowchart LR
  W[Web / PWA] --> API[Supabase Edge Function API]
  I[iOS App] --> API
  API --> AUTH[Supabase Auth]
  API --> DB[(PostgreSQL)]
  B[監視バッチ] --> API
  DB --> API
```

WebとiOSは同じAPIを利用するため、以下の情報が端末間で共有されます。

- アカウント
- プロフィール
- 通知ON/OFF
- 登録条件
- 補助金一覧
- 条件一致通知
- 通知の既読状態

## 1. Supabase

Supabaseプロジェクトを作成し、SQL Editorで以下を順番に実行します。

1. `supabase/migrations/202606060001_initial_schema.sql`
2. `supabase/migrations/202606060002_seed.sql`
3. `supabase/migrations/202606060003_shared_preferences.sql`

Supabase CLIでsecretとFunctionを設定します。

```bash
supabase secrets set BATCH_SECRET=replace-with-a-long-random-value
supabase secrets set ALLOWED_ORIGINS=https://your-web-domain.example
supabase functions deploy api --no-verify-jwt
```

複数のWebドメインを許可する場合、`ALLOWED_ORIGINS` をカンマ区切りで設定します。

```text
https://app.example.com,https://staging.example.com
```

開発時のみすべて許可する場合は `*` を設定できます。本番では利用ドメインを限定してください。

## 2. Web

ホスティング側の環境変数へ以下を設定します。

```text
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

ビルド時に `web/scripts/build.mjs` が `web/dist/config.js` を生成します。Supabase anon keyはブラウザで利用する公開用キーです。`service_role` keyや`BATCH_SECRET`は絶対にWebへ入れないでください。

### Vercel

Vercelで `web` フォルダをプロジェクトルートとして指定し、Build Commandを `node scripts/build.mjs`、Output Directoryを `dist` に設定します。

### Netlify

リポジトリ直下の `netlify.toml` にビルドと公開フォルダを設定済みです。GitHubリポジトリを接続し、環境変数を登録するとデプロイできます。

### その他の静的ホスティング

`web` フォルダをそのまま配信できます。以下が必要です。

- HTTPS
- `.mjs` を `text/javascript` で配信
- `manifest.webmanifest` を配信
- Service Workerのルートを `/sw.js` として維持

## 3. iOS

MacのXcodeで `ios/SubsidyInfo.xcodeproj` を開き、TargetのBuild Settingsへ設定します。

```text
USE_DEMO_DATA = NO
SUPABASE_URL = https://YOUR_PROJECT.supabase.co
SUPABASE_ANON_KEY = YOUR_SUPABASE_ANON_KEY
```

同じSupabaseプロジェクトをWebとiOSへ設定すると、同じメールアドレスでログインした利用者のデータが共有されます。

## 4. 監視バッチ

GitHub Actions secretsへ以下を登録します。

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `BATCH_SECRET`

`.github/workflows/subsidy-batch.yml` が6時間ごとに以下を実行します。

1. 新着補助金の検知
2. ユーザー条件との照合
3. 通知履歴の作成

## 5. 認証設定

Supabase DashboardのAuthentication設定で以下を確認します。

- Site URL: Web本番URL
- Redirect URLs: Web本番URLと必要なステージングURL
- メール確認: 本番では有効を推奨
- パスワード最小文字数: 8文字以上を推奨

## 6. 動作確認

```bash
cd batch
npm test
```

Webのローカル確認:

```bash
cd web
node serve.mjs
```

ブラウザで `http://127.0.0.1:4174` を開きます。

## セキュリティ

- ユーザー所有データはPostgreSQL RLSで分離
- `service_role` keyはEdge Function内だけで利用
- バッチAPIは`BATCH_SECRET`で保護
- Webの許可Originを本番ドメインに限定可能
- iOSトークンはKeychainへ保存
- WebセッションはブラウザのlocalStorageへ保存
- アクセストークン期限切れ時はrefresh tokenで自動更新
