/**
 * RamenX Rate Limiter
 *
 * 二重防御:
 *  Layer 1: メモリ内バーストリミッター（同一インスタンス内の連打防止）
 *  Layer 2: Supabase永続化（1日あたりの上限チェック）
 *
 * Vercel Serverless は複数インスタンスで実行されるため、
 * Layer 1 だけではインスタンス間で共有されない。
 * Layer 2 (Supabase) で確実に1日の上限を守る。
 */

import { SupabaseClient } from "@supabase/supabase-js";

// ---------- 設定 ----------

const DAILY_AI_JUDGE_LIMIT = 5; // 1ユーザー1日5回まで
const BURST_WINDOW_MS = 60_000; // 1分間のバーストウィンドウ
const BURST_MAX = 3; // 1分間に最大3回

// ---------- Layer 1: メモリ内バーストリミッター ----------

type BurstEntry = { count: number; windowStart: number };
const burstMap = new Map<string, BurstEntry>();

// メモリリーク防止: 5分おきに古いエントリを掃除
if (typeof globalThis !== "undefined") {
  const CLEANUP_INTERVAL = 5 * 60_000;
  const cleanupKey = "__ramenx_burst_cleanup";

  if (!(globalThis as any)[cleanupKey]) {
    (globalThis as any)[cleanupKey] = setInterval(() => {
      const now = Date.now();
      for (const [key, entry] of burstMap) {
        if (now - entry.windowStart > BURST_WINDOW_MS * 2) {
          burstMap.delete(key);
        }
      }
    }, CLEANUP_INTERVAL);
  }
}

function checkBurst(userId: string): { allowed: boolean; retryAfterMs: number } {
  const now = Date.now();
  const entry = burstMap.get(userId);

  if (!entry || now - entry.windowStart > BURST_WINDOW_MS) {
    burstMap.set(userId, { count: 1, windowStart: now });
    return { allowed: true, retryAfterMs: 0 };
  }

  if (entry.count >= BURST_MAX) {
    const retryAfterMs = BURST_WINDOW_MS - (now - entry.windowStart);
    return { allowed: false, retryAfterMs };
  }

  entry.count += 1;
  return { allowed: true, retryAfterMs: 0 };
}

// ---------- Layer 2: Supabase日次リミット ----------

async function checkDailyLimit(
  supabase: SupabaseClient,
  userId: string
): Promise<{ allowed: boolean; used: number; limit: number }> {
  // 今日の0:00 (UTC) を取得
  const todayStart = new Date();
  todayStart.setUTCHours(0, 0, 0, 0);

  const { count, error } = await supabase
    .from("ai_judge_usage")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", todayStart.toISOString());

  if (error) {
    console.error("[RateLimit] Supabase query error:", error);
    // DBエラー時はフェイルオープン（許可）にして
    // バーストリミッターに頼る
    return { allowed: true, used: 0, limit: DAILY_AI_JUDGE_LIMIT };
  }

  const used = count ?? 0;
  return {
    allowed: used < DAILY_AI_JUDGE_LIMIT,
    used,
    limit: DAILY_AI_JUDGE_LIMIT,
  };
}

async function recordUsage(
  supabase: SupabaseClient,
  userId: string
): Promise<void> {
  const { error } = await supabase
    .from("ai_judge_usage")
    .insert({ user_id: userId });

  if (error) {
    console.error("[RateLimit] Failed to record usage:", error);
  }
}

// ---------- 公開API ----------

export type RateLimitResult =
  | { allowed: true }
  | { allowed: false; reason: string; retryAfterMs?: number };

export async function checkAiJudgeRateLimit(
  supabase: SupabaseClient,
  userId: string
): Promise<RateLimitResult> {
  // Layer 1: バースト防止
  const burst = checkBurst(userId);
  if (!burst.allowed) {
    return {
      allowed: false,
      reason: `連続リクエストの上限に達しました。${Math.ceil(burst.retryAfterMs / 1000)}秒後に再試行してください。`,
      retryAfterMs: burst.retryAfterMs,
    };
  }

  // Layer 2: 日次上限
  const daily = await checkDailyLimit(supabase, userId);
  if (!daily.allowed) {
    return {
      allowed: false,
      reason: `本日のAI審査回数が上限（${daily.limit}回/日）に達しました。明日またご利用ください。（使用: ${daily.used}/${daily.limit}）`,
    };
  }

  return { allowed: true };
}

export { recordUsage, DAILY_AI_JUDGE_LIMIT };
