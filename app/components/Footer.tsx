import styles from "./Footer.module.css";

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>🍜 RamenX</div>
        <p className={styles.tagline}>ラーメンへの愛を、もっと自由に。</p>
        <div className={styles.links}>
          {["利用規約", "プライバシー", "お問い合わせ", "ヘルプ"].map((l) => (
            <a key={l} href="#" className={styles.link}>
              {l}
            </a>
          ))}
        </div>
        <div className={styles.divider} />
        <p className={styles.copy}>© 2026 RamenX — Built with 🍜 and ❤️</p>
      </div>
    </footer>
  );
}
