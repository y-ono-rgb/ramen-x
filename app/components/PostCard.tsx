"use client";

import styles from "./PostCard.module.css";

type PostData = {
  id: string;
  content: string;
  image_url: string | null;
  user_id: string;
  is_certified_ramen: boolean;
  created_at: string;
  profiles: { username: string; avatar_url: string | null } | null;
};

type Props = {
  post: PostData;
  index: number;
};

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "たった今";
  if (mins < 60) return `${mins}分前`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}時間前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}日前`;
  return new Date(dateStr).toLocaleDateString("ja-JP");
}

export default function PostCard({ post, index }: Props) {
  const username = post.profiles?.username || "匿名ユーザー";

  return (
    <article
      className={styles.card}
      style={{ animationDelay: `${index * 0.05}s` }}
    >
      {/* Image */}
      {post.image_url && (
        <div className={styles.imageWrap}>
          <img src={post.image_url} alt="" className={styles.image} />
          {/* Steam effect on certified */}
          {post.is_certified_ramen && (
            <div className={styles.steamContainer}>
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className={styles.steam}
                  style={{ animationDelay: `${i * 0.3}s` }}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <div className={styles.body}>
        {/* User row */}
        <div className={styles.userRow}>
          <div className={styles.avatar}>
            {post.profiles?.avatar_url ? (
              <img src={post.profiles.avatar_url} alt="" />
            ) : (
              "🍜"
            )}
          </div>
          <div className={styles.userInfo}>
            <div className={styles.nameRow}>
              <span className={styles.userName}>{username}</span>
              {post.is_certified_ramen && (
                <span className={styles.certBadge}>
                  <span>✓</span> 認定ラーメン
                </span>
              )}
            </div>
            <span className={styles.time}>{timeAgo(post.created_at)}</span>
          </div>
        </div>

        {/* Content */}
        {post.content && (
          <p className={styles.content}>{post.content}</p>
        )}

        {/* Actions */}
        <div className={styles.actions}>
          <button className={styles.actionBtn}>🤍 いいね</button>
          <button className={styles.actionBtn}>💬 コメント</button>
          <button className={`${styles.actionBtn} ${styles.actionRight}`}>
            🔖
          </button>
        </div>
      </div>
    </article>
  );
}
