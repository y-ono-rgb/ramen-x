# 🚀 RamenX デプロイメントガイド

Vercel + Supabase + OpenAI の本番デプロイ手順と注意事項。

---

## 目次

1. [事前準備チェックリスト](#1-事前準備チェックリスト)
2. [Supabase 本番設定](#2-supabase-本番設定)
3. [Vercel デプロイ手順](#3-vercel-デプロイ手順)
4. [環境変数の設定（⚠️ 最重要）](#4-環境変数の設定-最重要)
5. [OpenAI APIキーの安全管理](#5-openai-apiキーの安全管理)
6. [デプロイ後の確認事項](#6-デプロイ後の確認事項)
7. [トラブルシューティング](#7-トラブルシューティング)
8. [コスト管理](#8-コスト管理)
9. [セキュリティ対策一覧](#9-セキュリティ対策一覧)

---

## 1. 事前準備チェックリスト

```
□ Supabaseプロジェクト作成済み
□ supabase_migration.sql 実行済み
□ supabase_migration_v2_ratelimit.sql 実行済み  ← NEW
□ Supabase Auth メール認証 有効化済み
□ Supabase Auth 匿名認証 有効化済み（使う場合）
□ OpenAI APIキー取得済み（GPT-4o使用可能なプラン）
□ Vercelアカウント作成済み
□ GitHubリポジトリにコードをpush済み
```

---

## 2. Supabase 本番設定

### 2.1 SQLマイグレーション実行

Supabase Dashboard > SQL Editor で以下を**順番に**実行：

```
1. supabase_migration.sql       ← Phase 1 テーブル
2. supabase_migration_v2_ratelimit.sql  ← レートリミット用テーブル
```

### 2.2 Auth設定

**Dashboard > Authentication > Settings:**

| 設定項目 | 値 |
|---------|-----|
| Site URL | `https://your-app.vercel.app` |
| Redirect URLs | `https://your-app.vercel.app/auth/callback` |
| Enable email confirmations | 本番: ON 推奨 |
| Allow anonymous sign-ins | 任意 |

> ⚠️ **Site URL を必ず本番URLに更新してください。**
> これを忘れると、メール確認リンクがlocalhostを指してしまいます。

### 2.3 Storage設定

`ramen-images` バケットが作成済みであることを確認。
マイグレーションSQLで作成されますが、Dashboard > Storage でも確認可能。

---

## 3. Vercel デプロイ手順

### 方法A: GitHub連携（推奨）

```bash
# 1. リポジトリにpush
git init && git add . && git commit -m "RamenX v1.0"
git remote add origin https://github.com/YOUR_USER/ramenx.git
git push -u origin main

# 2. Vercel Dashboardで:
#    - "Add New Project" → GitHubリポジトリを選択
#    - Framework: Next.js（自動検出）
#    - 環境変数を設定（下記参照）
#    - "Deploy" をクリック
```

### 方法B: Vercel CLI

```bash
npm i -g vercel
vercel login
vercel --prod
```

### vercel.json の設定内容

```json
{
  "regions": ["hnd1"],              ← 東京リージョン（日本ユーザー向け）
  "functions": {
    "app/api/posts/route.ts": {
      "maxDuration": 30             ← OpenAI API呼び出しに最大30秒
    }
  }
}
```

> Vercel Hobbyプランの maxDuration 上限は60秒。
> Proプランは300秒まで。GPT-4o Visionは通常5〜15秒で応答。

---

## 4. 環境変数の設定（⚠️ 最重要）

### Vercel Dashboard > Settings > Environment Variables

| 変数名 | 値 | 環境 | 注意 |
|--------|-----|------|------|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://xxxx.supabase.co` | Production, Preview, Development | 公開OK |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `eyJhbGciOiJI...` | Production, Preview, Development | 公開OK（RLSで保護） |
| `OPENAI_API_KEY` | `sk-...` | **Production のみ** | 🔴 絶対に漏洩させないこと |
| `NEXT_PUBLIC_SITE_URL` | `https://your-app.vercel.app` | Production | OGP用 |

### ⚠️ 環境変数に関する重要事項

**1. `NEXT_PUBLIC_` prefix のルール:**
```
NEXT_PUBLIC_SUPABASE_URL     → ブラウザに公開される（OK: RLSで保護）
NEXT_PUBLIC_SUPABASE_ANON_KEY → ブラウザに公開される（OK: RLSで保護）
OPENAI_API_KEY               → サーバーサイドのみ（🔴 NEXT_PUBLIC_ を絶対に付けない）
```

**2. Supabase接続が切れる主な原因:**

| 症状 | 原因 | 対策 |
|------|------|------|
| `Invalid API key` | 環境変数が空 | Vercel Dashboard で値を再設定 |
| `CORS error` | Supabase URLの末尾スラッシュ | URLの末尾 `/` を削除 |
| `JWT expired` | セッション切れ | middleware.ts が自動更新（実装済み） |
| `RLS violation` | ポリシー未設定 | マイグレーションSQL再実行 |
| 本番で接続できない | 環境変数の「環境」チェック漏れ | Production にチェックが入っているか確認 |

**3. Preview環境（PRブランチ）で別のSupabaseプロジェクトを使いたい場合:**
- Vercel の Environment Variables で Preview 用の値を別途設定可能
- 本番DBをPreviewで使うと意図しないデータ変更のリスクあり

---

## 5. OpenAI APIキーの安全管理

### やるべきこと

```
✅ OPENAI_API_KEY には NEXT_PUBLIC_ を付けない
✅ OpenAI Dashboard で使用量上限 (Usage Limit) を設定する
✅ プロジェクト用のAPIキーを個別発行する（個人キーを流用しない）
✅ .env.local は .gitignore に含まれていることを確認
✅ アプリ側でレートリミットを実装済み（5回/日/ユーザー）
```

### OpenAI 使用量上限の設定（強く推奨）

**OpenAI Dashboard > Settings > Limits:**

| 設定 | 推奨値 | 目的 |
|------|--------|------|
| Monthly budget (Hard limit) | $20〜$50 | 万が一の暴走を防止 |
| Email alert threshold | $10 | 早期警告 |

> GPT-4o Vision の `detail: "low"` を使用しているため、
> 1回の審査コストは約 $0.002〜$0.005。
> 1日100回使われても月$15程度。

### もしキーが漏洩した場合

1. **即座に** OpenAI Dashboard でキーを無効化
2. 新しいキーを発行
3. Vercel 環境変数を更新
4. Vercel で再デプロイ（`vercel --prod`）

---

## 6. デプロイ後の確認事項

### 動作チェックリスト

```bash
# 1. サイトアクセス確認
curl -I https://your-app.vercel.app

# 2. セキュリティヘッダー確認
curl -I https://your-app.vercel.app | grep -i "x-frame\|x-content\|referrer"

# 3. OGP確認ツール
# https://ogp.me/ や以下のツールでOG画像を確認：
# - Facebook: https://developers.facebook.com/tools/debug/
# - Twitter:  https://cards-dev.twitter.com/validator
# - LINE:     https://poker.line.naver.jp/
```

### 手動テスト項目

```
□ トップページが表示される
□ ログイン/新規登録/匿名ログインが動作する
□ テキストのみ投稿ができる
□ 画像付き投稿ができる
□ AI審査ON で投稿 → 認定バッジが表示される
□ AI審査 を6回目実行 → レートリミットエラーが表示される
□ タイムラインに全投稿が表示される
□ OGP画像がSNSシェア時に表示される
```

---

## 7. トラブルシューティング

### ビルドエラー

```
Error: Cannot find module '@/lib/rate-limiter'
```
→ `tsconfig.json` の `paths` 設定を確認：`"@/*": ["./*"]`

### API Route タイムアウト

```
FUNCTION_INVOCATION_TIMEOUT
```
→ `vercel.json` の `maxDuration` を確認（OpenAI呼び出しは最大15秒程度）

### Supabase接続エラー（本番のみ）

```
FetchError: request to https://xxx.supabase.co failed
```
→ Supabase Dashboard > Settings > API で URL/Key を再確認
→ Vercel 環境変数が **Production** にチェックされているか確認

### OGP画像が表示されない

→ `NEXT_PUBLIC_SITE_URL` が正しいか確認
→ `app/opengraph-image.tsx` が Edge Runtime で動作するか確認
→ デプロイ後、SNSのキャッシュがクリアされるまで待つ（数分〜数時間）

---

## 8. コスト管理

### 月額コスト見積もり

| サービス | プラン | 月額 | 備考 |
|---------|--------|------|------|
| Vercel | Hobby (無料) | $0 | 商用は Pro $20/月 推奨 |
| Supabase | Free | $0 | 500MB DB, 1GB Storage |
| OpenAI | 従量課金 | $5〜$30 | ユーザー数次第 |
| **合計** | | **$5〜$50** | |

### OpenAI コスト最適化（実装済み）

1. ✅ `detail: "low"` で画像解析（トークン数削減）
2. ✅ チェックボックスOFF時はAPI呼び出しスキップ
3. ✅ レートリミット: 5回/日/ユーザー
4. ✅ `max_tokens: 150` で応答を制限
5. ✅ `temperature: 0` で安定した短い応答

---

## 9. セキュリティ対策一覧

| 対策 | 実装状況 | ファイル |
|------|---------|--------|
| OpenAI Key サーバー限定 | ✅ | `app/api/posts/route.ts` |
| Supabase RLS | ✅ | `supabase_migration.sql` |
| AI審査レートリミット (5回/日) | ✅ | `lib/rate-limiter.ts` |
| バーストリミット (3回/分) | ✅ | `lib/rate-limiter.ts` |
| 入力バリデーション | ✅ | `app/api/posts/route.ts` |
| 画像サイズ上限 (5MB) | ✅ | `app/api/posts/route.ts` |
| 画像形式制限 (JPEG/PNG/GIF/WebP) | ✅ | `app/api/posts/route.ts` |
| Content-Length制限 (1000文字) | ✅ | `app/api/posts/route.ts` |
| セキュリティヘッダー | ✅ | `next.config.js` |
| X-Powered-By 非表示 | ✅ | `next.config.js` |
| Auth セッション自動更新 | ✅ | `middleware.ts` |
| Storage パス分離 (user_id別) | ✅ | `app/api/posts/route.ts` |

---

## デプロイコマンドまとめ

```bash
# 初回デプロイ
vercel

# 本番デプロイ
vercel --prod

# 環境変数追加 (CLI)
vercel env add OPENAI_API_KEY production

# ログ確認
vercel logs --follow

# ロールバック
vercel rollback
```

---

**🍜 デプロイ完了後、`https://your-app.vercel.app` でラーメンの世界へ！**
