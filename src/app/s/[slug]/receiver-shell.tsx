"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { ArrowLeft } from "@phosphor-icons/react";
import type {
  ReceiverStep,
  Surprise,
  SurprisePreview,
} from "@/lib/surprise-contract";
import { hasGiftLink } from "@/lib/surprise-contract";
import { Opening } from "@/features/opening/opening";
import { UnlockGame } from "@/features/unlock/unlock-game";
import { BirthdayCard } from "@/features/memory/card/birthday-card";
import { preloadScrapbook, Scrapbook } from "@/features/memory/scrapbook/scrapbook";
import { GiftReveal } from "@/features/gift/gift-reveal";
import { Share } from "@/features/share/share";
import {
  getEarliestMediaExpiry,
  mergeRefreshedMedia,
} from "@/lib/receiver-media-recovery";
import { getReceiverSteps } from "./receiver-flow";
import { WeChatShareGuide } from "./wechat-share-guide";
import styles from "./receiver-shell.module.css";

type ReceiverShellProps = {
  surprise: Surprise | SurprisePreview;
  onExitPreview?: () => void;
  isDemo?: boolean;
};

export function ReceiverShell({ surprise, onExitPreview, isDemo = false }: ReceiverShellProps) {
  const [step, setStep] = useState<ReceiverStep>("opening");
  const [currentSurprise, setCurrentSurprise] = useState(surprise);
  const [mediaRefreshing, setMediaRefreshing] = useState(false);
  const [mediaRecoveryError, setMediaRecoveryError] = useState<string>();
  const refreshInFlight = useRef<Promise<boolean> | null>(null);
  const automaticErrorAttempts = useRef(0);
  const hasGift = hasGiftLink(currentSurprise.gift) || (isDemo && currentSurprise.gift.kind === "link");
  const steps = getReceiverSteps(currentSurprise.unlock.kind !== "none", hasGift);
  const currentIndex = steps.indexOf(step);
  const isPreview = "mode" in currentSurprise && currentSurprise.mode === "preview";
  const isLocalMedia = isPreview || isDemo;
  const isFindGiftStep = step === "unlock" && currentSurprise.unlock.kind === "find-gift";
  const isScrapbookStep = step === "memory" && currentSurprise.memory.kind === "scrapbook";
  const isEndingStep = step === "gift" || step === "share";
  const canReturnToMemory = step === "gift" || step === "share";
  const isBeforeScrapbook = step === "unlock" || (step === "opening" && currentSurprise.unlock.kind === "none");
  const portraitUrl = currentSurprise.portrait?.imageUrl;

  useEffect(() => {
    if (isPreview || !isBeforeScrapbook || currentSurprise.memory.kind !== "scrapbook") return;
    // Published user photos use private, no-store URLs. Warm only the public layers for those works.
    preloadScrapbook(currentSurprise.memory.scrapbook, isDemo);
  }, [currentSurprise.memory, isBeforeScrapbook, isDemo, isPreview]);

  useEffect(() => {
    if (step !== "memory") return;
    const isBlueEnding = currentSurprise.portrait?.templateId === "blue";
    if (hasGift) {
      preload("/assets/gift/gift-preopen-hero-v2.webp", { as: "image", fetchPriority: "low" });
    }
    preload(
      isBlueEnding
        ? "/assets/gift/gift-ending-heading-ornaments-blue-v1.webp"
        : "/assets/gift/gift-ending-heading-ornaments-v1.webp",
      { as: "image", fetchPriority: "low" },
    );
    preload(
      isBlueEnding
        ? "/assets/gift/gift-ending-footer-blue-v1.webp"
        : "/assets/gift/gift-ending-footer-v1.webp",
      { as: "image", fetchPriority: "low" },
    );
    if (!portraitUrl) {
      preload("/assets/gift/tada-gift-receipt-hero-v2.webp", { as: "image", fetchPriority: "low" });
    } else if (isDemo) {
      preload(portraitUrl, { as: "image", fetchPriority: "low" });
    }
  }, [currentSurprise.portrait?.templateId, hasGift, isDemo, portraitUrl, step]);

  const advance = (expected: ReceiverStep, next: ReceiverStep) => {
    setStep((current) => (current === expected ? next : current));
  };

  const handleUnlockComplete = () => advance("unlock", "memory");
  const handleUnlockFallback = () => advance("unlock", "memory");
  const refreshMedia = useCallback((reason: "expiry" | "error" | "manual") => {
    if (isLocalMedia || !("slug" in currentSurprise)) return Promise.resolve(false);
    if (refreshInFlight.current) return refreshInFlight.current;
    if (reason === "error") {
      if (automaticErrorAttempts.current >= 2) {
        setMediaRecoveryError("照片暂时无法自动恢复，请手动重试。");
        return Promise.resolve(false);
      }
      automaticErrorAttempts.current += 1;
    }
    const slug = currentSurprise.slug;
    const publicationId = currentSurprise.id;
    setMediaRefreshing(true);
    const request = (async () => {
      try {
        const response = await fetch(`/api/s/${encodeURIComponent(slug)}/media`, {
          method: "POST",
          credentials: "omit",
          headers: { Accept: "application/json" },
        });
        if (!response.ok) {
          setMediaRecoveryError(response.status === 404 || response.status === 410
            ? "这份惊喜已经失效，照片无法重新加载。"
            : "照片暂时无法恢复，请检查网络后重试。");
          return false;
        }
        const body = await response.json() as { surprise?: Surprise };
        if (!body.surprise || body.surprise.id !== publicationId || body.surprise.slug !== slug) {
          setMediaRecoveryError("照片暂时无法恢复，请稍后重试。");
          return false;
        }
        const refreshed = body.surprise;
        setCurrentSurprise((current) => "mode" in current
          ? current
          : mergeRefreshedMedia(current, refreshed));
        setMediaRecoveryError(undefined);
        return true;
      } catch {
        setMediaRecoveryError("照片暂时无法恢复，请检查网络后重试。");
        return false;
      } finally {
        setMediaRefreshing(false);
        refreshInFlight.current = null;
      }
    })();
    refreshInFlight.current = request;
    return request;
  }, [currentSurprise, isLocalMedia]);

  useEffect(() => {
    if (isLocalMedia || !("slug" in currentSurprise)) return;
    const expiry = getEarliestMediaExpiry(currentSurprise);
    if (!expiry) return;
    const refreshIfDue = () => {
      if (Date.now() + 5_000 >= expiry) void refreshMedia("expiry");
    };
    const timer = window.setTimeout(
      () => void refreshMedia("expiry"),
      Math.max(0, expiry - Date.now() - 30_000),
    );
    const onVisibility = () => {
      if (document.visibilityState === "visible") refreshIfDue();
    };
    window.addEventListener("focus", refreshIfDue);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", refreshIfDue);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [currentSurprise, isLocalMedia, refreshMedia]);

  const handleMediaLoad = () => {
    setMediaRecoveryError(undefined);
  };

  return (
    <main data-receiver-flow className={`relative isolate mx-auto flex w-full max-w-[430px] flex-col bg-[var(--page)] px-4 pb-5 pt-4 sm:px-5 ${isEndingStep ? styles.endingShell : "min-h-[100dvh]"}`}>
      <header className={styles.header} aria-label="惊喜流程进度">
        <div className={styles.headerLeft}>
          {canReturnToMemory ? (
            <button
              type="button"
              className={styles.backButton}
              onClick={() => setStep("memory")}
              aria-label="回到上一页查看心意"
            >
              <ArrowLeft size={18} weight="bold" aria-hidden="true" />
            </button>
          ) : null}
          <div className={styles.recipientTag}>
            {isPreview ? (
              <span className={styles.previewBadge}>预览</span>
            ) : null}
            <span className={styles.recipientPrefix} aria-hidden="true">To</span>
            <span className={styles.recipientName}>{currentSurprise.recipient.displayName}</span>
          </div>
        </div>
        <div
          className={styles.progressDots}
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={steps.length}
          aria-valuenow={currentIndex + 1}
          aria-label={`惊喜进度：第 ${currentIndex + 1} 步，共 ${steps.length} 步`}
        >
          {steps.map((item, index) => (
            <span
              key={item}
              aria-hidden="true"
              className={`${styles.progressDot} ${
                index === currentIndex
                  ? styles.progressDotCurrent
                  : index < currentIndex
                    ? styles.progressDotDone
                    : ""
              }`}
            />
          ))}
        </div>
      </header>

      <div className={`flex flex-1 ${isEndingStep ? styles.endingContent : isFindGiftStep ? "items-start pt-6 pb-4" : isScrapbookStep ? "items-start py-4" : "items-center py-4"}`}>
        {step === "opening" ? (
          <Opening
            recipient={currentSurprise.recipient}
            sender={currentSurprise.sender}
            opening={currentSurprise.opening}
            onOpen={() => advance(
              "opening",
              currentSurprise.unlock.kind === "none" ? "memory" : "unlock",
            )}
          />
        ) : (
          <div
            key={step}
            className={`${styles.stageEnter} ${
              isEndingStep
                ? styles.stageEnterEnding
                : isFindGiftStep || isScrapbookStep
                  ? styles.stageEnterStart
                  : ""
            }`}
          >
            {step === "unlock" && currentSurprise.unlock.kind !== "none" && (
              <UnlockGame
                config={currentSurprise.unlock}
                onComplete={handleUnlockComplete}
                onFallback={handleUnlockFallback}
              />
            )}
            {step === "memory" && currentSurprise.memory.kind === "card" && (
              <BirthdayCard
                recipient={currentSurprise.recipient}
                sender={currentSurprise.sender}
                card={currentSurprise.memory.card}
                continueLabel={hasGift ? "继续拆礼物" : "收下这份祝福"}
                onContinue={() => advance("memory", hasGift ? "gift" : "share")}
              />
            )}
            {step === "memory" && currentSurprise.memory.kind === "scrapbook" && (
              <Scrapbook
                scrapbook={currentSurprise.memory.scrapbook}
                continueLabel={hasGift ? "继续拆礼物" : "收下这份祝福"}
                onContinue={() => advance("memory", hasGift ? "gift" : "share")}
                onMediaError={isLocalMedia ? undefined : () => void refreshMedia("error")}
                onMediaLoad={isLocalMedia ? undefined : handleMediaLoad}
                onRetryMedia={isLocalMedia ? undefined : () => refreshMedia("manual")}
                mediaRefreshing={mediaRefreshing}
                mediaRecoveryError={mediaRecoveryError}
              />
            )}
            {step === "gift" && hasGift && (
              <GiftReveal
                gift={currentSurprise.gift}
                isDemo={isDemo}
                recipientName={currentSurprise.recipient.displayName}
                portrait={currentSurprise.portrait}
                onReplay={() => setStep("opening")}
                onExitPreview={isPreview ? onExitPreview : undefined}
                onMediaError={isLocalMedia ? undefined : () => void refreshMedia("error")}
                onMediaLoad={isLocalMedia ? undefined : handleMediaLoad}
                onRetryMedia={isLocalMedia ? undefined : () => refreshMedia("manual")}
                mediaRefreshing={mediaRefreshing}
                mediaRecoveryError={mediaRecoveryError}
              />
            )}
            {step === "share" && (
              <Share
                recipientName={currentSurprise.recipient.displayName}
                gift={currentSurprise.gift}
                portrait={currentSurprise.portrait}
                onReplay={() => setStep("opening")}
                onExitPreview={isPreview ? onExitPreview : undefined}
                onMediaError={isLocalMedia ? undefined : () => void refreshMedia("error")}
                onMediaLoad={isLocalMedia ? undefined : handleMediaLoad}
                onRetryMedia={isLocalMedia ? undefined : () => refreshMedia("manual")}
                mediaRefreshing={mediaRefreshing}
                mediaRecoveryError={mediaRecoveryError}
              />
            )}
          </div>
        )}
      </div>
      <WeChatShareGuide enabled={!isPreview} />
    </main>
  );
}
