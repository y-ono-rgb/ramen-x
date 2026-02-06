"use client";

import styles from "./Header.module.css";

type Props = {
  user: any | null;
  onLoginClick: () => void;
  onLogout: () => void;
};

export default function Header({ user, onLoginClick, onLogout }: Props) {
  const scrollTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  return (
    <header className={styles.header}>
      {/* Noren bar */}
      <div className={styles.norenBar}>
        {Array.from({ length: 50 }).map((_, i) => (
          <div
            key={i}
            className={styles.norenPiece}
            style={{
              background: i % 2 === 0 ? "var(--primary)" : "var(--primary-dark)",
              animationDelay: `${i * 0.04}s`,
            }}
          />
        ))}
      </div>

      <div className={styles.inner}>
        {/* Logo */}
        <div className={styles.logo} onClick={scrollTop}>
          <div className={styles.logoIcon}>🍜</div>
          <div>
            <div className={styles.logoText}>RamenX</div>
            <div className={styles.logoSub}>ラーメン特化SNS</div>
          </div>
        </div>

        {/* User area */}
        {user ? (
          <div className={styles.userArea}>
            <div className={styles.avatar}>
              {user.user_metadata?.avatar_url ? (
                <img src={user.user_metadata.avatar_url} alt="" />
              ) : (
                "🍜"
              )}
            </div>
            <div>
              <div className={styles.userName}>
                {user.user_metadata?.username ||
                  user.email?.split("@")[0] ||
                  "匿名"}
              </div>
              <button className={styles.logoutBtn} onClick={onLogout}>
                ログアウト
              </button>
            </div>
          </div>
        ) : (
          <button className={styles.loginBtn} onClick={onLoginClick}>
            ログイン
          </button>
        )}
      </div>
    </header>
  );
}
