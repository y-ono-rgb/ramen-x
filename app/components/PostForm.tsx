"use client";

import { useRef, useState } from "react";
import styles from "./PostForm.module.css";

type Props = {
  user: any;
  onPostCreated: (post: any, aiResult: any) => void;
};

export default function PostForm({ user, onPostCreated }: Props) {
  const [content, setContent] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [requestAiJudge, setRequestAiJudge] = useState(false);
  const [isPosting, setIsPosting] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("");
  const [formError, setFormError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);

  const aiLoadingMessages = [
    "🍜 AIが麺をすすっています...",
    "🔍 スープの深みを分析中...",
    "🥢 麺のコシを確認しています...",
    "🍥 トッピングを精査中...",
  ];

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setImagePreview(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handlePost = async () => {
    if (!content.trim() && !imageFile) return;
    setIsPosting(true);
    setFormError("");

    // Cycle loading messages for AI judge
    let msgIndex = 0;
    let msgInterval: NodeJS.Timeout | undefined;
    if (requestAiJudge) {
      setLoadingMessage(aiLoadingMessages[0]);
      msgInterval = setInterval(() => {
        msgIndex = (msgIndex + 1) % aiLoadingMessages.length;
        setLoadingMessage(aiLoadingMessages[msgIndex]);
      }, 2000);
    } else {
      setLoadingMessage("投稿中...");
    }

    try {
      const formData = new FormData();
      formData.append("content", content);
      if (imageFile) formData.append("image", imageFile);
      formData.append("request_ai_judge", String(requestAiJudge));

      const res = await fetch("/api/posts", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        // レートリミットの場合は特別メッセージ
        if (res.status === 429 || data.rate_limited) {
          setFormError(data.error || "リクエスト制限に達しました");
          return;
        }
        throw new Error(data.error || "投稿に失敗しました");
      }

      onPostCreated(data.post, data.ai_judge);
      setContent("");
      clearImage();
      setRequestAiJudge(false);
    } catch (err: any) {
      setFormError(err.message);
    } finally {
      if (msgInterval) clearInterval(msgInterval);
      setIsPosting(false);
      setLoadingMessage("");
    }
  };

  const displayName =
    user.user_metadata?.username || user.email?.split("@")[0] || "匿名";

  return (
    <div className={`${styles.container} animate-fade-in`}>
      {/* Loading overlay */}
      {isPosting && (
        <div className={styles.loadingOverlay}>
          <div className={styles.loadingContent}>
            <div className={styles.loadingSpinner}>🍥</div>
            <p className={styles.loadingText}>{loadingMessage}</p>
          </div>
        </div>
      )}

      <div className={styles.row}>
        <div className={styles.avatar}>🍜</div>
        <div className={styles.formBody}>
          <textarea
            ref={textRef}
            className={styles.textarea}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="今日のラーメンはどうだった？🍜"
            maxLength={1000}
          />

          {/* Image preview */}
          {imagePreview && (
            <div className={styles.imagePreview}>
              <img src={imagePreview} alt="preview" />
              <button className={styles.removeImage} onClick={clearImage}>
                ×
              </button>
            </div>
          )}

          {/* Error display */}
          {formError && (
            <div className={styles.formError}>
              <span>⚠️</span> {formError}
              <button
                className={styles.formErrorClose}
                onClick={() => setFormError("")}
              >
                ×
              </button>
            </div>
          )}

          {/* AI Judge checkbox */}
          <label className={styles.aiJudgeLabel}>
            <input
              type="checkbox"
              checked={requestAiJudge}
              onChange={(e) => setRequestAiJudge(e.target.checked)}
              className={styles.aiJudgeCheckbox}
            />
            <span className={styles.aiJudgeIcon}>🍜</span>
            <span className={styles.aiJudgeText}>
              ラーメン審査を依頼する（AI判定）
            </span>
            {requestAiJudge && (
              <span className={styles.aiJudgeBadge}>ON</span>
            )}
          </label>

          {/* Action row */}
          <div className={styles.actions}>
            <div className={styles.actionsLeft}>
              <input
                type="file"
                ref={fileRef}
                accept="image/*"
                onChange={handleImageSelect}
                style={{ display: "none" }}
              />
              <button
                className={styles.photoBtn}
                onClick={() => fileRef.current?.click()}
              >
                📸 写真
              </button>
            </div>
            <button
              className={styles.postBtn}
              onClick={handlePost}
              disabled={isPosting || (!content.trim() && !imageFile)}
            >
              投稿する
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
