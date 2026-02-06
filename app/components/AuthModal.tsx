"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase-browser";
import styles from "./AuthModal.module.css";

type Props = {
  onClose: () => void;
  onAuthSuccess: () => void;
};

export default function AuthModal({ onClose, onAuthSuccess }: Props) {
  const [mode, setMode] = useState<"login" | "signup" | "anonymous">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const supabase = createClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (mode === "anonymous") {
        const { error } = await supabase.auth.signInAnonymously();
        if (error) throw error;
      } else if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { username: username || email.split("@")[0] },
          },
        });
        if (error) throw error;
      }
      onAuthSuccess();
    } catch (err: any) {
      setError(err.message || "認証エラーが発生しました");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div
        className={`${styles.modal} animate-slide-down`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Branding */}
        <div className={styles.brand}>
          <div className={styles.brandEmoji}>🍜</div>
          <h2 className={styles.brandTitle}>RamenX</h2>
          <p className={styles.brandSub}>ラーメン好きのためのSNS</p>
        </div>

        {/* Tabs */}
        <div className={styles.tabs}>
          {(
            [
              { key: "login", label: "ログイン" },
              { key: "signup", label: "新規登録" },
              { key: "anonymous", label: "匿名" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              className={`${styles.tab} ${mode === tab.key ? styles.tabActive : ""}`}
              onClick={() => {
                setMode(tab.key);
                setError("");
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {error && <div className={styles.error}>{error}</div>}

        {mode === "anonymous" ? (
          <div className={styles.anonSection}>
            <p className={styles.anonText}>
              匿名でラーメンの感想を共有しましょう！
              <br />
              アカウント登録なしですぐに始められます。
            </p>
            <button
              className={styles.anonBtn}
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? "接続中..." : "🎭 匿名ではじめる"}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {mode === "signup" && (
              <div className={styles.field}>
                <label className={styles.label}>ユーザー名</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="ラーメン太郎"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
            )}
            <div className={styles.field}>
              <label className={styles.label}>メールアドレス</label>
              <input
                type="email"
                className={styles.input}
                placeholder="ramen@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>パスワード</label>
              <input
                type="password"
                className={styles.input}
                placeholder="••••••••"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className={styles.submitBtn}
              disabled={loading}
            >
              {loading
                ? "処理中..."
                : mode === "login"
                  ? "ログイン 🍜"
                  : "アカウント作成 🍜"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
