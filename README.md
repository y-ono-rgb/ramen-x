# 🍜 RamenX — ラーメン特化SNS

AI認定ラーメンバッジ付きのラーメン特化ソーシャルネットワーク。

## アーキテクチャ

```
┌───────────────────────────────────────────────────────┐
│  Next.js 15 (App Router)                              │
│                                                       │
│  ┌─────────┐  ┌──────────┐  ┌───────────────────────┐│
│  │ page.tsx │→ │ PostForm │→ │ POST /api/posts       ││
│  │ (Client) │  │ (Client) │  │  ├─ Supabase Storage  ││
│  └────┬─────┘  └──────────┘  │  ├─ OpenAI GPT-4o    ││
│       │                      │  └─ Supabase Insert   ││
│       ↓                      └───────────────────────┘│
│  ┌──────────────────┐                                 │
│  │ GET /api/posts   │ ← Supabase (posts + profiles)  │
│  └──────────────────┘                                 │
└───────────────────────────────────────────────────────┘
```

## セットアップ

### 1. 依存インストール

```bash
cd ramenx
npm install
```

### 2. Supabase プロジェクト作成

1. [supabase.com](https://supabase.com) でプロジェクト作成
2. SQL Editor で `supabase_migration.sql` を実行
3. Authentication > Settings で Email Auth を有効化
4. 匿名ログインを使う場合: Authentication > Settings > "Allow anonymous sign-ins" を ON

### 3. 環境変数

`.env.local.example` をコピーして `.env.local` を作成:

```bash
cp .env.local.example .env.local
```

以下を設定:

| 変数 | 取得場所 |
|------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Dashboard > Settings > API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Dashboard > Settings > API |
| `OPENAI_API_KEY` | [platform.openai.com](https://platform.openai.com/api-keys) |

> ⚠️ `OPENAI_API_KEY` は `NEXT_PUBLIC_` prefix なし。サーバーサイドのみで使用されます。

### 4. 起動

```bash
npm run dev
```

http://localhost:3000 でアクセス。

## 機能一覧

### Phase 1 ✅
- ヘッダー（木目調＋暖簾デザイン）
- Supabase Auth（メール / 匿名ログイン）
- タイムライン表示（`posts` + `profiles` JOIN）
- 投稿フォーム（テキスト＋画像アップロード）
- レスポンシブデザイン

### Phase 2 ✅
- 画像 → Supabase Storage アップロード
- AI ラーメン審査（GPT-4o Vision）
  - 投稿時に「ラーメン審査を依頼する」チェックボックス
  - 合格: ラーメン / つけ麺 / まぜそば / 油そば
  - 不合格: 蕎麦 / うどん / パスタ / 非食品
- 認定ラーメンバッジ表示
- ローディングアニメーション（「AIが麺をすすっています...」）
- AI判定結果トースト通知

## ファイル構成

```
ramenx/
├── app/
│   ├── api/
│   │   └── posts/
│   │       └── route.ts          # GET: タイムライン / POST: 投稿+AI審査
│   ├── auth/
│   │   └── callback/
│   │       └── route.ts          # Supabase Auth callback
│   ├── components/
│   │   ├── Header.tsx / .module.css
│   │   ├── AuthModal.tsx / .module.css
│   │   ├── PostForm.tsx / .module.css    # AI審査チェックボックス付き
│   │   ├── PostCard.tsx / .module.css
│   │   ├── Toast.tsx / .module.css       # AI判定結果表示
│   │   └── Footer.tsx / .module.css
│   ├── globals.css
│   ├── layout.tsx
│   ├── page.tsx                  # メインページ (Client Component)
│   └── page.module.css
├── lib/
│   ├── supabase-browser.ts       # ブラウザ用 Supabase client
│   └── supabase-server.ts        # サーバー用 Supabase client
├── middleware.ts                  # Auth cookie refresh
├── supabase_migration.sql        # DB スキーマ
├── .env.local.example
├── next.config.js
├── package.json
└── tsconfig.json
```

## AI審査フロー

```
ユーザーが投稿 (チェックON)
        ↓
POST /api/posts (Server)
        ↓
┌───────────────────────────┐
│ 1. Supabase Storage Upload │
│ 2. OpenAI GPT-4o 呼び出し  │
│    - 画像 + テキスト送信    │
│    - JSON判定結果を取得     │
│ 3. posts INSERT            │
│    (is_certified_ramen)    │
└───────────────────────────┘
        ↓
  レスポンス → Toast表示
```

## セキュリティ

- `OPENAI_API_KEY` はサーバーサイド API Route でのみ使用（フロント漏洩なし）
- Supabase RLS で本人のみ投稿・削除可能
- 画像は `{user_id}/{timestamp}.{ext}` パスで Storage に保存
- middleware.ts で全リクエストの Auth セッション自動更新
