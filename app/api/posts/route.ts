import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import OpenAI from "openai";
import {
  checkAiJudgeRateLimit,
  recordUsage,
} from "@/lib/rate-limiter";

// ---------- constants ----------

const MAX_CONTENT_LENGTH = 1000;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
];

// ---------- helpers ----------

async function getSupabase() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (c: any[]) => {
          try {
            c.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {}
        },
      },
    }
  );
}

/** セキュリティヘッダー付きレスポンス */
function jsonResponse(body: any, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: {
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
    },
  });
}

// ---------- AI ramen judge ----------

async function judgeRamen(
  content: string,
  imageUrl: string | null
): Promise<{ is_ramen: boolean; reason: string }> {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const systemPrompt = `あなたは厳格なラーメン審査員「麺マスター」です。
ユーザーが投稿した画像またはテキストが、以下のいずれかに該当するか判定してください：

【合格（is_ramen: true）】
- ラーメン（豚骨、醤油、味噌、塩、担々麺、家系など全種類）
- つけ麺
- まぜそば / 油そば
- 台湾まぜそば
- 二郎系ラーメン

【不合格（is_ramen: false）】
- 蕎麦（そば）
- うどん
- パスタ / スパゲッティ
- フォー（ベトナム料理）
- ラーメン以外の食べ物
- 食べ物でないもの

必ず以下のJSON形式のみで回答してください（他のテキストは不要）：
{"is_ramen": true/false, "reason": "日本語で30文字以内の判定理由"}`;

  const userContent: any[] = [];

  if (imageUrl) {
    userContent.push({
      type: "image_url" as const,
      image_url: { url: imageUrl, detail: "low" as const },
    });
  }

  userContent.push({
    type: "text" as const,
    text: content
      ? `投稿テキスト: 「${content}」\nこの投稿はラーメンですか？`
      : "この画像はラーメンですか？",
  });

  try {
    const res = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userContent },
      ],
      max_tokens: 150,
      temperature: 0,
    });

    const raw = res.choices[0]?.message?.content?.trim() ?? "";
    const jsonMatch = raw.match(/\{[\s\S]*?\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        is_ramen: Boolean(parsed.is_ramen),
        reason: String(parsed.reason ?? "判定完了"),
      };
    }
  } catch (err) {
    console.error("[AI Judge Error]", err);
  }

  return { is_ramen: false, reason: "AI判定に失敗しました" };
}

// ============================================================
// GET: タイムライン取得
// ============================================================

export async function GET() {
  const supabase = await getSupabase();

  const { data, error } = await supabase
    .from("posts")
    .select(`
      id,
      content,
      image_url,
      user_id,
      is_certified_ramen,
      created_at,
      profiles ( username, avatar_url )
    `)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return jsonResponse({ error: error.message }, 500);
  }

  return jsonResponse({ posts: data });
}

// ============================================================
// POST: 投稿作成 + AI審査（レートリミット付き）
// ============================================================

export async function POST(request: NextRequest) {
  const supabase = await getSupabase();

  // ── 1. 認証チェック ──
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return jsonResponse({ error: "ログインが必要です" }, 401);
  }

  // ── 2. リクエスト解析 ──
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonResponse({ error: "不正なリクエスト形式です" }, 400);
  }

  const content = ((formData.get("content") as string) ?? "").trim();
  const imageFile = formData.get("image") as File | null;
  const requestAiJudge = formData.get("request_ai_judge") === "true";

  // ── 3. 入力バリデーション ──
  if (!content && (!imageFile || imageFile.size === 0)) {
    return jsonResponse(
      { error: "テキストまたは画像が必要です" },
      400
    );
  }

  if (content.length > MAX_CONTENT_LENGTH) {
    return jsonResponse(
      { error: `テキストは${MAX_CONTENT_LENGTH}文字以内にしてください` },
      400
    );
  }

  if (imageFile && imageFile.size > 0) {
    if (imageFile.size > MAX_IMAGE_SIZE) {
      return jsonResponse(
        { error: "画像は5MB以内にしてください" },
        400
      );
    }
    if (!ALLOWED_IMAGE_TYPES.includes(imageFile.type)) {
      return jsonResponse(
        { error: "画像形式はJPEG, PNG, GIF, WebPのみ対応しています" },
        400
      );
    }
  }

  // ── 4. レートリミット（AI審査リクエスト時のみ） ──
  if (requestAiJudge) {
    const rateCheck = await checkAiJudgeRateLimit(supabase, user.id);
    if (!rateCheck.allowed) {
      return jsonResponse(
        {
          // 修正済みの箇所: エラー文言を直接指定して回避
          error: "1日のAI審査上限（5回）に達しました。明日またお試しください。",
          rate_limited: true,
        },
        429
      );
    }
  }

  // ── 5. 画像アップロード ──
  let imageUrl: string | null = null;

  if (imageFile && imageFile.size > 0) {
    const ext = imageFile.name.split(".").pop()?.toLowerCase() ?? "jpg";
    const safeName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const filePath = `${user.id}/${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from("ramen-images")
      .upload(filePath, imageFile, {
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) {
      return jsonResponse(
        { error: `画像アップロード失敗: ${uploadError.message}` },
        500
      );
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("ramen-images").getPublicUrl(filePath);
    imageUrl = publicUrl;
  }

  // ── 6. AI ラーメン審査 ──
  let isCertified = false;
  let aiReason = "";

  if (requestAiJudge) {
    // 使用記録（審査実行前に記録して確実にカウント）
    await recordUsage(supabase, user.id);

    const result = await judgeRamen(content, imageUrl);
    isCertified = result.is_ramen;
    aiReason = result.reason;
  }

  // ── 7. 投稿保存 ──
  const { data: post, error: insertError } = await supabase
    .from("posts")
    .insert({
      content,
      image_url: imageUrl,
      user_id: user.id,
      is_certified_ramen: isCertified,
    })
    .select(`
      id,
      content,
      image_url,
      user_id,
      is_certified_ramen,
      created_at,
      profiles ( username, avatar_url )
    `)
    .single();

  if (insertError) {
    return jsonResponse({ error: insertError.message }, 500);
  }

  return jsonResponse({
    post,
    ai_judge: requestAiJudge
      ? { is_ramen: isCertified, reason: aiReason }
      : null,
  });
}
