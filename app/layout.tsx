import "./globals.css";
import type { Metadata } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://ramenx.vercel.app";

export const metadata: Metadata = {
  title: {
    default: "RamenX — ラーメン特化SNS",
    template: "%s | RamenX",
  },
  description:
    "ラーメンへの愛を共有するSNS。AI認定ラーメンバッジで、あなたの一杯を証明しよう。",
  keywords: [
    "ラーメン",
    "SNS",
    "ramen",
    "つけ麺",
    "AI",
    "グルメ",
    "食べログ",
    "ラーメンレビュー",
  ],
  authors: [{ name: "RamenX Team" }],
  creator: "RamenX",
  metadataBase: new URL(SITE_URL),

  // OGP
  openGraph: {
    type: "website",
    locale: "ja_JP",
    url: SITE_URL,
    siteName: "RamenX",
    title: "RamenX — ラーメン特化SNS 🍜",
    description:
      "ラーメンへの愛を共有しよう。AI認定バッジで、あなたの一杯を証明。",
    // opengraph-image.tsx が自動生成する
  },

  // Twitter Card
  twitter: {
    card: "summary_large_image",
    title: "RamenX — ラーメン特化SNS 🍜",
    description:
      "ラーメンへの愛を共有しよう。AI認定バッジで、あなたの一杯を証明。",
    creator: "@ramenx_sns",
    // twitter-image.tsx が自動生成する
  },

  // その他
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
