"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import styles from "./wechat-share-guide.module.css";

const GUIDE_HASH = "#wechat-share-guide";

export function WeChatShareGuide({ enabled }: { enabled: boolean }) {
  const [visible, setVisible] = useState(false);
  const dismissButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (window.location.hash !== GUIDE_HASH) return;

    // Remove the marker before the user opens WeChat's menu, so only the work URL is forwarded.
    window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    if (!enabled || !/MicroMessenger/i.test(navigator.userAgent)) return;
    const timer = window.setTimeout(() => setVisible(true), 0);
    return () => window.clearTimeout(timer);
  }, [enabled]);

  useEffect(() => {
    if (!visible) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dismissButton.current?.focus();
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setVisible(false);
    };
    window.addEventListener("keydown", dismissOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", dismissOnEscape);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="wechat-share-guide-title">
      <div className={styles.content}>
        <div className={styles.illustration} aria-hidden="true">
          <Image
            src="/assets/tada/tada-companion-guide-v2.webp"
            alt=""
            width={106}
            height={106}
            className={styles.tada}
          />
          <svg className={styles.arrow} viewBox="0 0 220 150" fill="none" focusable="false">
            <path d="M89 129C134 121 134 74 181 45" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="3 7" />
            <path d="m169 42 16-2-5 15" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className={styles.menuIcon}>···</span>
        </div>
        <h2 id="wechat-share-guide-title">把惊喜发给 TA</h2>
        <p>点右上角「···」，再选「转发给朋友」</p>
        <button ref={dismissButton} type="button" onClick={() => setVisible(false)}>知道啦</button>
      </div>
    </div>
  );
}
