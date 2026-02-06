import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "RamenX — ラーメン特化SNS";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #4E342E 0%, #3E2723 40%, #C62828 100%)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Background decoration */}
        <div
          style={{
            position: "absolute",
            top: "-60px",
            right: "-60px",
            fontSize: "300px",
            opacity: 0.08,
            transform: "rotate(-15deg)",
            display: "flex",
          }}
        >
          🍜
        </div>
        <div
          style={{
            position: "absolute",
            bottom: "-40px",
            left: "-40px",
            fontSize: "200px",
            opacity: 0.06,
            transform: "rotate(20deg)",
            display: "flex",
          }}
        >
          🍥
        </div>

        {/* Noren bar top */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: "12px",
            display: "flex",
            gap: "3px",
          }}
        >
          {Array.from({ length: 80 }).map((_, i) => (
            <div
              key={i}
              style={{
                width: "14px",
                height: "12px",
                background: i % 2 === 0 ? "#C62828" : "#8E0000",
                borderRadius: "0 0 4px 4px",
              }}
            />
          ))}
        </div>

        {/* Main content */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            position: "relative",
          }}
        >
          {/* Logo emoji */}
          <div
            style={{
              fontSize: "96px",
              marginBottom: "16px",
              display: "flex",
            }}
          >
            🍜
          </div>

          {/* Title */}
          <div
            style={{
              fontSize: "72px",
              fontWeight: 900,
              color: "#FFFFFF",
              letterSpacing: "6px",
              lineHeight: 1,
              marginBottom: "16px",
              display: "flex",
            }}
          >
            RamenX
          </div>

          {/* Subtitle */}
          <div
            style={{
              fontSize: "28px",
              color: "#FFC046",
              letterSpacing: "8px",
              fontWeight: 700,
              marginBottom: "32px",
              display: "flex",
            }}
          >
            ラーメン特化SNS
          </div>

          {/* Tagline */}
          <div
            style={{
              fontSize: "22px",
              color: "rgba(255,255,255,0.7)",
              letterSpacing: "2px",
              display: "flex",
            }}
          >
            あなたの一杯が、誰かの次の一杯になる。
          </div>

          {/* Badges */}
          <div
            style={{
              display: "flex",
              gap: "16px",
              marginTop: "36px",
            }}
          >
            {["AI認定バッジ", "写真投稿", "ラーメンコミュニティ"].map(
              (text) => (
                <div
                  key={text}
                  style={{
                    padding: "10px 24px",
                    borderRadius: "24px",
                    border: "2px solid rgba(255,255,255,0.25)",
                    color: "rgba(255,255,255,0.8)",
                    fontSize: "16px",
                    fontWeight: 600,
                    display: "flex",
                  }}
                >
                  {text}
                </div>
              )
            )}
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
