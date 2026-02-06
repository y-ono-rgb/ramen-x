"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase-browser";
import Header from "./components/Header";
import AuthModal from "./components/AuthModal";
import PostForm from "./components/PostForm";
import PostCard from "./components/PostCard";
import Footer from "./components/Footer";
import Toast from "./components/Toast";
import styles from "./page.module.css";

export default function Home() {
  const supabase = createClient();

  const [user, setUser] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAuth, setShowAuth] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "info" | "warn";
    aiResult?: { is_ramen: boolean; reason: string } | null;
  } | null>(null);

  // ---------- Auth ----------

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  // ---------- Data ----------

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/posts");
      const data = await res.json();
      if (data.posts) setPosts(data.posts);
    } catch (err) {
      console.error("Failed to fetch posts:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  // ---------- Post created ----------

  const handlePostCreated = (
    post: any,
    aiResult: { is_ramen: boolean; reason: string } | null
  ) => {
    // Prepend new post to timeline
    setPosts((prev) => [post, ...prev]);

    if (aiResult) {
      setToast({
        message: aiResult.is_ramen
          ? "🎉 認定ラーメン！投稿しました"
          : "投稿しました（ラーメン認定なし）",
        type: aiResult.is_ramen ? "success" : "warn",
        aiResult,
      });
    } else {
      setToast({ message: "✅ 投稿しました！", type: "success" });
    }
  };

  // ---------- Render ----------

  return (
    <>
      <Header
        user={user}
        onLoginClick={() => setShowAuth(true)}
        onLogout={handleLogout}
      />

      {showAuth && (
        <AuthModal
          onClose={() => setShowAuth(false)}
          onAuthSuccess={() => {
            setShowAuth(false);
            fetchPosts();
          }}
        />
      )}

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          aiResult={toast.aiResult}
          onClose={() => setToast(null)}
        />
      )}

      <main className={styles.main}>
        {/* Hero (when not logged in) */}
        {!user && (
          <div className={`${styles.hero} animate-fade-in`}>
            <div className={styles.heroBg}>🍜</div>
            <h1 className={styles.heroTitle}>RamenX</h1>
            <p className={styles.heroText}>
              ラーメンへの愛を共有しよう。
              <br />
              あなたの一杯が、誰かの次の一杯になる。
            </p>
            <button
              className={styles.heroCta}
              onClick={() => setShowAuth(true)}
            >
              今すぐはじめる →
            </button>
          </div>
        )}

        {/* Post form */}
        {user && (
          <PostForm user={user} onPostCreated={handlePostCreated} />
        )}

        {/* Timeline header */}
        <div className={styles.timelineHeader}>
          <div className={styles.timelineBar} />
          <h2 className={styles.timelineTitle}>タイムライン</h2>
          <div className={styles.timelineLine} />
          <span className={styles.timelineCount}>{posts.length}件</span>
        </div>

        {/* Posts */}
        {loading ? (
          <div className={styles.loader}>
            <div className={styles.loaderSpinner}>🍥</div>
            <p>読み込み中...</p>
          </div>
        ) : posts.length === 0 ? (
          <div className={styles.empty}>
            <div className={styles.emptyIcon}>🍜</div>
            <p className={styles.emptyText}>
              まだ投稿がありません。
              <br />
              最初のラーメンを投稿しましょう！
            </p>
          </div>
        ) : (
          <div className={styles.postList}>
            {posts.map((post, i) => (
              <PostCard key={post.id} post={post} index={i} />
            ))}
          </div>
        )}
      </main>

      <Footer />
    </>
  );
}
