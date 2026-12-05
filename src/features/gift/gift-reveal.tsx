"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { GiftContent, PortraitPosterContent } from "@/lib/surprise-contract";
import { ConfettiBurst } from "@/features/shared/confetti-burst";
import { PrimaryButton } from "@/features/shared/placeholders";
import {
  getGiftLinkPlatform,
  type GiftLinkPlatformId,
} from "./gift-link-platform";
import styles from "./gift-reveal.module.css";

type GiftRevealProps = {
  gift: GiftContent;
  isDemo?: boolean;
  recipientName: string;
  portrait?: PortraitPosterContent;
  onReplay: () => void;
  onExitPreview?: () => void;
  onMediaError?: () => void;
  onMediaLoad?: () => void;
  onRetryMedia?: () => Promise<boolean>;
  mediaRefreshing?: boolean;
  mediaRecoveryError?: string;
};

function PlatformIcon({ platform }: { platform: GiftLinkPlatformId }) {
  if (platform === "taobao") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6.5 8.25h11l-.7 10H7.2l-.7-10Z" />
        <path d="M9 9V6.8a3 3 0 0 1 6 0V9" />
        <path d="M9.2 13.1h5.6M12 10.8v4.6" />
      </svg>
    );
  }

  if (platform === "jd") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="m5.25 8.2 6.75-3 6.75 3v8.1l-6.75 3-6.75-3V8.2Z" />
        <path d="m5.5 8.35 6.5 3 6.5-3M12 11.35v7.5" />
        <path d="m8.65 6.7 6.55 3" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m9.35 14.65 5.3-5.3" />
      <path d="M9.15 10.85a3.54 3.54 0 0 0-5 0L1.1 13.9a3.54 3.54 0 0 0 5 5l1-1" />
      <path d="M14.85 13.15a3.54 3.54 0 0 0 5 0l3.05-3.05a3.54 3.54 0 0 0-5-5l-1 1" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m9 5 7 7-7 7" />
    </svg>
  );
}

export function GiftReveal({
  gift,
  isDemo = false,
  recipientName,
  portrait,
  onReplay,
  onExitPreview,
  onMediaError,
  onMediaLoad,
  onRetryMedia,
  mediaRefreshing = false,
  mediaRecoveryError,
}: GiftRevealProps) {
  const [revealed, setRevealed] = useState(false);
  const [opening, setOpening] = useState(false);
  const [failedPortraitUrl, setFailedPortraitUrl] = useState<string>();
  const didRevealRef = useRef(false);
  const revealTimerRef = useRef<number | null>(null);
  const platform = getGiftLinkPlatform(gift.externalUrl);
  const portraitFailed = Boolean(portrait && failedPortraitUrl === portrait.imageUrl);
  const endingTheme = portrait?.templateId === "blue" ? "blue" : "warm";
  const headingOrnamentSrc = endingTheme === "blue"
    ? "/assets/gift/gift-ending-heading-ornaments-blue-v1.webp"
    : "/assets/gift/gift-ending-heading-ornaments-v1.webp";
  const footerOrnamentSrc = endingTheme === "blue"
    ? "/assets/gift/gift-ending-footer-blue-v1.webp"
    : "/assets/gift/gift-ending-footer-v1.webp";

  useEffect(() => {
    return () => {
      if (revealTimerRef.current !== null) {
        window.clearTimeout(revealTimerRef.current);
      }
    };
  }, []);

  const reveal = () => {
    if (didRevealRef.current) {
      return;
    }

    didRevealRef.current = true;
    const prefersReducedMotion = typeof window !== "undefined"
      && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      setRevealed(true);
      return;
    }

    setOpening(true);
    revealTimerRef.current = window.setTimeout(() => {
      revealTimerRef.current = null;
      setOpening(false);
      setRevealed(true);
    }, 360);
  };

  return (
    <section className={styles.reveal}>
      {!revealed ? (
        <div className={`${styles.preopen} ${opening ? styles.preopenOpening : ""}`}>
          <Image
            src="/assets/gift/gift-preopen-hero-v2.webp"
            alt="Tada 站在一份珊瑚色礼盒旁，把礼物送到啦"
            width={1086}
            height={1448}
            unoptimized
            className={styles.preopenHero}
          />
          <PrimaryButton decorated onClick={reveal} disabled={opening}>
            {opening ? "正在拆开…" : "拆开礼物"}
          </PrimaryButton>
        </div>
      ) : (
        <div className={styles.receipt} data-theme={endingTheme}>
          <ConfettiBurst variant="ending" theme={endingTheme} />
          <div className={styles.titleArea}>
            <Image
              src={headingOrnamentSrc}
              alt=""
              aria-hidden="true"
              width={2172}
              height={724}
              unoptimized
              className={styles.titleOrnaments}
            />
            <span className={styles.titleKicker} aria-hidden="true">HAPPY BIRTHDAY</span>
            <h1 className={styles.title}>
              <span className={styles.titleLead}>生日快乐，</span>
              <span className={styles.titleName}>{recipientName}！</span>
            </h1>
          </div>

          {portrait && !portraitFailed ? (
            <div className={styles.portraitPoster}>
              <Image
                key={portrait.imageUrl}
                src={portrait.imageUrl}
                alt={`${recipientName} 的生日主角海报`}
                width={720}
                height={720}
                loading="eager"
                unoptimized
                className={styles.portraitPosterImage}
                onLoad={onMediaLoad}
                onError={() => {
                  setFailedPortraitUrl(portrait.imageUrl);
                  onMediaError?.();
                }}
              />
            </div>
          ) : portrait ? (
            <div className={styles.portraitRecovery} role="status" aria-live="polite">
              <p>{mediaRecoveryError ?? "主角海报暂时没能打开。"}</p>
              <button
                type="button"
                disabled={mediaRefreshing}
                onClick={async () => {
                  if (!onRetryMedia || await onRetryMedia()) setFailedPortraitUrl(undefined);
                }}
              >{mediaRefreshing ? "正在恢复…" : "重新加载海报"}</button>
            </div>
          ) : (
            <Image
              src="/assets/gift/tada-gift-receipt-hero-v2.webp"
              alt="Tada 从打开的珊瑚色礼盒中探出头，四周飘着彩纸"
              width={954}
              height={713}
              unoptimized
              className={styles.receiptHero}
            />
          )}

          <p className={styles.message}>{isDemo && !platform ? "这份心意，已经送到你面前。" : "还有一份礼物，等你打开。"}</p>

          <div className={styles.linkSection}>
            {platform ? (
              <a
                href={platform.url}
                target="_blank"
                rel="noreferrer noopener"
                className={styles.platformCard}
                aria-label={`打开${platform.name}${platform.kind === "gift" ? "送礼页" : "礼物商品页"}（新窗口）`}
              >
                <span className={styles.platformIcon} data-platform={platform.id}>
                  <PlatformIcon platform={platform.id} />
                </span>
                <span className={styles.platformText}>
                  <strong>{platform.name}{platform.kind === "gift" ? "送礼页" : "商品页"}</strong>
                  <span>{platform.domain}</span>
                </span>
                <span className={styles.arrowIcon}>
                  <ArrowIcon />
                </span>
              </a>
            ) : (
              <div className={styles.platformCard} aria-disabled="true">
                <span className={styles.platformIcon} data-platform="generic">
                  <PlatformIcon platform="generic" />
                </span>
                <span className={styles.platformText} role={isDemo ? undefined : "alert"}>
                  <strong>{isDemo ? "礼物展示示例" : "礼物链接暂时不可用"}</strong>
                  <span>{isDemo ? "此示例暂不提供真实领取链接" : "请联系送礼人"}</span>
                </span>
              </div>
            )}
          </div>

          <div className={styles.actions}>
            <button type="button" className={styles.textAction} onClick={onReplay}>再看一次</button>
            {onExitPreview ? (
              <button type="button" className={styles.textAction} onClick={onExitPreview}>回去继续编辑</button>
            ) : (
              <Link href="/create" className={styles.textAction}>我也想做一份</Link>
            )}
          </div>
          <Image
            src={footerOrnamentSrc}
            alt=""
            aria-hidden="true"
            width={1774}
            height={887}
            unoptimized
            className={styles.footerOrnaments}
          />
        </div>
      )}
    </section>
  );
}
