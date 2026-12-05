"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { GiftContent, PortraitPosterContent } from "@/lib/surprise-contract";
import { getPublicGiftLink } from "@/lib/gift-link-policy";
import { ConfettiBurst } from "@/features/shared/confetti-burst";
import styles from "./share.module.css";

type ShareProps = {
  recipientName: string;
  gift: GiftContent;
  portrait?: PortraitPosterContent;
  onReplay: () => void;
  onExitPreview?: () => void;
  onMediaError?: () => void;
  onMediaLoad?: () => void;
  onRetryMedia?: () => Promise<boolean>;
  mediaRefreshing?: boolean;
  mediaRecoveryError?: string;
};

export function Share({
  recipientName,
  gift,
  portrait,
  onReplay,
  onExitPreview,
  onMediaError,
  onMediaLoad,
  onRetryMedia,
  mediaRefreshing = false,
  mediaRecoveryError,
}: ShareProps) {
  const giftLink = gift.kind === "link" ? getPublicGiftLink(gift.externalUrl) : null;
  const [failedPortraitUrl, setFailedPortraitUrl] = useState<string>();
  const portraitFailed = Boolean(portrait && failedPortraitUrl === portrait.imageUrl);
  const endingTheme = portrait?.templateId === "blue" ? "blue" : "warm";
  const headingOrnamentSrc = endingTheme === "blue"
    ? "/assets/gift/gift-ending-heading-ornaments-blue-v1.webp"
    : "/assets/gift/gift-ending-heading-ornaments-v1.webp";
  const footerOrnamentSrc = endingTheme === "blue"
    ? "/assets/gift/gift-ending-footer-blue-v1.webp"
    : "/assets/gift/gift-ending-footer-v1.webp";

  return (
    <section className={styles.ending} data-theme={endingTheme} aria-labelledby="birthday-ending-title">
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
        <h1 id="birthday-ending-title" className={styles.title}>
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
          >
            {mediaRefreshing ? "正在恢复…" : "重新加载海报"}
          </button>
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

      <p className={styles.message}>
        愿这份心意，陪你开启开心的新一岁。
      </p>

      <div className={styles.actions}>
        {giftLink ? (
          <a className={styles.giftLink} href={giftLink.url} target="_blank" rel="noopener noreferrer">
            {giftLink.kind === "gift" ? "打开送礼页" : "查看商品页"}
          </a>
        ) : null}
        <div className={styles.secondaryActions}>
          <button type="button" className={styles.textAction} onClick={onReplay}>再看一次</button>
          {onExitPreview ? (
            <button type="button" className={styles.textAction} onClick={onExitPreview}>回去继续编辑</button>
          ) : (
            <Link href="/create" className={styles.textAction}>我也想做一份</Link>
          )}
        </div>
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
    </section>
  );
}
