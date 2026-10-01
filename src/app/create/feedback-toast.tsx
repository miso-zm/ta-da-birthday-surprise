"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./feedback-toast.module.css";

type Notice = { id: number; message: string; tone: "success" | "error" };

export function useFeedbackToast() {
  const [notice, setNotice] = useState<Notice | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextId = useRef(0);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const showToast = useCallback((message: string, tone: Notice["tone"] = "success") => {
    if (timer.current) clearTimeout(timer.current);
    setNotice({ id: ++nextId.current, message, tone });
    timer.current = setTimeout(() => {
      setNotice(null);
      timer.current = null;
    }, tone === "error" ? 4000 : 2500);
  }, []);

  return { notice, showToast };
}

export function FeedbackToast({ notice }: { notice: Notice | null }) {
  if (!notice) return null;

  return (
    <div
      key={notice.id}
      className={styles.toast}
      data-tone={notice.tone}
      role={notice.tone === "error" ? "alert" : "status"}
    >
      {notice.message}
    </div>
  );
}
