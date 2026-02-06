"use client";

import { useEffect, useState } from "react";
import styles from "./Toast.module.css";

type Props = {
  message: string;
  type?: "success" | "info" | "warn";
  aiResult?: { is_ramen: boolean; reason: string } | null;
  duration?: number;
  onClose: () => void;
};

export default function Toast({
  message,
  type = "success",
  aiResult,
  duration = 5000,
  onClose,
}: Props) {
  useEffect(() => {
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const baseClass =
    type === "success"
      ? styles.success
      : type === "warn"
        ? styles.warn
        : styles.info;

  return (
    <div className={`${styles.toast} ${baseClass} animate-slide-down`}>
      <div className={styles.main}>{message}</div>
      {aiResult && (
        <div className={styles.aiResult}>
          <span className={styles.aiIcon}>
            {aiResult.is_ramen ? "✅" : "❌"}
          </span>
          <span className={styles.aiReason}>{aiResult.reason}</span>
        </div>
      )}
    </div>
  );
}
