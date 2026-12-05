"use client";

import { useEffect, useRef, useState, type ChangeEvent, type CSSProperties, type PointerEvent } from "react";
import type { PortraitTemplateId, PortraitTransform, SenderPortraitDraft } from "../../lib/surprise-contract";
import {
  removePortraitBackground,
  warmPortraitBackgroundRemoval,
  type PortraitPhase,
} from "../../lib/portrait/remove-background";
import { createPortraitSticker } from "../../lib/portrait/sticker";
import {
  balloonTemplate,
  blueTemplate,
  clampPlacement,
  composePortraitTemplate,
  warmPortraitTemplate,
} from "../../lib/portrait/template";
import { PortraitTaskLifecycle, type PortraitTask } from "./portrait-task-lifecycle";
import styles from "./portrait-editor.module.css";

type PortraitEditorProps = {
  value?: SenderPortraitDraft;
  recipientName: string;
  onChange: (value?: SenderPortraitDraft) => void;
  onBusyChange?: (busy: boolean) => void;
};

const TEMPLATE_OPTIONS = [
  {
    id: "balloon" as const,
    name: "气球派对",
    description: "彩色气球、礼物和蛋糕",
    thumbnail: "/assets/portrait/balloon/background-v1.png",
  },
  {
    id: "blue" as const,
    name: "蓝调生日",
    description: "蓝白剪纸、星光和小贴纸",
    thumbnail: "/assets/portrait/blue/background-v1.png",
  },
];

function defaultTransform(templateId: PortraitTemplateId): PortraitTransform {
  const source = templateId === "blue" ? blueTemplate.portrait : balloonTemplate.portrait;
  return { ...source };
}

function abortError() {
  return new DOMException("已取消", "AbortError");
}

function blobToDataUrl(blob: Blob, signal?: AbortSignal): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    let settled = false;
    const finish = (error?: Error, value?: string) => {
      if (settled) return;
      settled = true;
      signal?.removeEventListener("abort", onAbort);
      if (error) reject(error); else resolve(value!);
    };
    const onAbort = () => {
      if (reader.readyState === FileReader.LOADING) reader.abort();
      finish(abortError());
    };
    if (signal?.aborted) return finish(abortError());
    signal?.addEventListener("abort", onAbort, { once: true });
    reader.onerror = () => finish(new Error("图片暂时无法保存，请重试。"));
    reader.onabort = () => finish(abortError());
    reader.onload = () => typeof reader.result === "string"
      ? finish(undefined, reader.result)
      : finish(new Error("图片暂时无法保存，请重试。"));
    reader.readAsDataURL(blob);
  });
}

async function dataUrlToBlob(value: string, signal?: AbortSignal): Promise<Blob> {
  const response = await fetch(value, { signal });
  if (!response.ok) throw new Error("已处理的照片无法读取，请重新选择。");
  return response.blob();
}

function isAbortError(value: unknown) {
  return value instanceof DOMException && value.name === "AbortError";
}

function cannotRetryPhoto(value: unknown) {
  if (!(value instanceof Error)) return false;
  return value.message.startsWith("请使用 JPG")
    || value.message.startsWith("照片请控制在")
    || value.message.startsWith("照片无法读取");
}

function phaseLabel(phase: PortraitPhase | "composing" | null) {
  if (phase === "decoding") return "正在读取照片…";
  if (phase === "loading") return "正在准备抠图工具…";
  if (phase === "processing") return "正在识别人物轮廓…";
  if (phase === "finishing") return "正在描上暖白贴纸边…";
  if (phase === "composing") return "正在放进生日海报…";
  return "";
}

function phaseProgress(phase: PortraitPhase | "composing" | null) {
  if (phase === "decoding") return 18;
  if (phase === "loading") return 38;
  if (phase === "processing") return 68;
  if (phase === "finishing") return 86;
  if (phase === "composing") return 96;
  return 0;
}

function layerStyle(position: PortraitTransform): CSSProperties {
  return {
    left: `${position.centerX * 100}%`,
    top: `${position.centerY * 100}%`,
    width: `${position.width * 100}%`,
    transform: `translate(-50%, -50%) rotate(${position.rotation}rad)`,
  };
}

export function PortraitEditor({ value, recipientName, onChange, onBusyChange }: PortraitEditorProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [lifecycle] = useState(() => new PortraitTaskLifecycle());
  const onBusyChangeRef = useRef(onBusyChange);
  const drag = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    start: PortraitTransform;
    width: number;
    height: number;
  } | null>(null);
  const [phase, setPhase] = useState<PortraitPhase | "composing" | null>(null);
  const [savingPoster, setSavingPoster] = useState(false);
  const [error, setError] = useState("");
  const sourcePhotoRef = useRef<{ file: File; url: string } | null>(null);
  const [sourcePhotoUrl, setSourcePhotoUrl] = useState("");
  const [placement, setPlacement] = useState<PortraitTransform>(() => value?.transform ?? defaultTransform("balloon"));
  const [activeTemplateId, setActiveTemplateId] = useState<PortraitTemplateId>(() => value?.templateId ?? "balloon");
  const [previewUrl, setPreviewUrl] = useState(value?.posterImageUrl ?? "");
  const placementRef = useRef(placement);
  const stickerRef = useRef<HTMLImageElement | null>(null);
  const dragFrame = useRef<number | null>(null);

  function paintSticker(nextPlacement: PortraitTransform) {
    const sticker = stickerRef.current;
    if (!sticker) return;
    sticker.style.left = `${nextPlacement.centerX * 100}%`;
    sticker.style.top = `${nextPlacement.centerY * 100}%`;
    sticker.style.width = `${nextPlacement.width * 100}%`;
    sticker.style.transform = `translate(-50%, -50%) rotate(${nextPlacement.rotation}rad)`;
  }

  function paintDraggedSticker(nextPlacement: PortraitTransform, start: PortraitTransform, width: number, height: number) {
    const sticker = stickerRef.current;
    if (!sticker) return;
    const x = (nextPlacement.centerX - start.centerX) * width;
    const y = (nextPlacement.centerY - start.centerY) * height;
    sticker.style.transform = `translate(-50%, -50%) translate3d(${x}px, ${y}px, 0) rotate(${nextPlacement.rotation}rad)`;
  }

  function cancelDragFrame() {
    if (dragFrame.current !== null) cancelAnimationFrame(dragFrame.current);
    dragFrame.current = null;
  }

  function updatePlacement(nextPlacement: PortraitTransform) {
    placementRef.current = nextPlacement;
    setPlacement(nextPlacement);
  }

  useEffect(() => {
    onBusyChangeRef.current = onBusyChange;
  }, [onBusyChange]);

  useEffect(() => {
    warmPortraitBackgroundRemoval();
    warmPortraitTemplate("balloon");
    warmPortraitTemplate("blue");
  }, []);

  useEffect(() => () => {
    // Cancel is reusable so React development-mode effect replay does not
    // leave this mounted editor with a permanently disposed coordinator.
    lifecycle.cancel();
    if (dragFrame.current !== null) cancelAnimationFrame(dragFrame.current);
    dragFrame.current = null;
    if (sourcePhotoRef.current) URL.revokeObjectURL(sourcePhotoRef.current.url);
    sourcePhotoRef.current = null;
    onBusyChangeRef.current?.(false);
  }, [lifecycle]);

  useEffect(() => {
    onBusyChange?.(Boolean(phase) || savingPoster);
  }, [onBusyChange, phase, savingPoster]);

  function clearSourcePhoto() {
    if (sourcePhotoRef.current) URL.revokeObjectURL(sourcePhotoRef.current.url);
    sourcePhotoRef.current = null;
    setSourcePhotoUrl("");
  }

  function cancelCurrentTask() {
    lifecycle.cancel();
    onBusyChangeRef.current?.(false);
    setPhase(null);
    setSavingPoster(false);
    clearSourcePhoto();
    setError("");
    if (value) {
      setActiveTemplateId(value.templateId);
      updatePlacement(value.transform);
      paintSticker(value.transform);
      setPreviewUrl(value.posterImageUrl);
    }
  }

  async function compose(task: PortraitTask, stickerImageUrl: string, templateId: PortraitTemplateId, nextPlacement: PortraitTransform, blocking = true) {
    if (!lifecycle.isCurrent(task)) return;
    if (blocking) setPhase("composing");
    setError("");
    try {
      const result = await composePortraitTemplate({
        sticker: await dataUrlToBlob(stickerImageUrl, task.signal),
        template: templateId,
        portrait: nextPlacement,
        signal: task.signal,
      });
      const posterImageUrl = await blobToDataUrl(result.blob, task.signal);
      if (!lifecycle.isCurrent(task)) return;
      setPreviewUrl(posterImageUrl);
      onChange({
        templateId,
        stickerImageUrl,
        posterImageUrl,
        transform: result.portrait,
      });
      clearSourcePhoto();
    } catch (caught) {
      if (isAbortError(caught) || !lifecycle.isCurrent(task)) return;
      setError(caught instanceof Error ? caught.message : "模板暂时没有生成，请重试。");
      if (value) {
        setActiveTemplateId(value.templateId);
        updatePlacement(value.transform);
        paintSticker(value.transform);
        clearSourcePhoto();
      }
    } finally {
      if (lifecycle.settle(task)) {
        if (blocking) setPhase(null);
        else setSavingPoster(false);
        onBusyChangeRef.current?.(false);
      }
    }
  }

  function startCompose(stickerImageUrl: string, templateId: PortraitTemplateId, nextPlacement: PortraitTransform, blocking = true) {
    const task = lifecycle.begin();
    onBusyChangeRef.current?.(true);
    setSavingPoster(!blocking);
    void compose(task, stickerImageUrl, templateId, nextPlacement, blocking);
  }

  function scheduleCompose(nextPlacement: PortraitTransform, templateId = activeTemplateId) {
    updatePlacement(nextPlacement);
    if (!value?.stickerImageUrl) return;
    onBusyChangeRef.current?.(true);
    setSavingPoster(true);
    const stickerImageUrl = value.stickerImageUrl;
    lifecycle.schedule(() => {
      startCompose(stickerImageUrl, templateId, nextPlacement, false);
    }, 280);
  }

  async function processPhoto(file: File) {
    const task = lifecycle.begin();
    setSavingPoster(false);
    setPhase("decoding");
    onBusyChangeRef.current?.(true);
    setError("");
    try {
      const cutout = await removePortraitBackground(file, {
        signal: task.signal,
        onPhase: (nextPhase) => {
          if (lifecycle.isCurrent(task)) setPhase(nextPhase);
        },
      });
      const sticker = await createPortraitSticker(cutout.blob, {
        displayWidth: 300,
        pixelRatio: 2,
        signal: task.signal,
      });
      const stickerImageUrl = await blobToDataUrl(sticker.blob, task.signal);
      if (!lifecycle.isCurrent(task)) return;
      const templateId = activeTemplateId;
      const nextPlacement = defaultTransform(templateId);
      updatePlacement(nextPlacement);
      await compose(task, stickerImageUrl, templateId, nextPlacement);
    } catch (caught) {
      if (isAbortError(caught) || !lifecycle.isCurrent(task)) return;
      setError(caught instanceof Error ? caught.message : "抠图没有完成，请重试或换一张照片。");
      if (value || cannotRetryPhoto(caught)) clearSourcePhoto();
    } finally {
      if (lifecycle.settle(task)) {
        setPhase(null);
        onBusyChangeRef.current?.(false);
      }
    }
  }

  function selectPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    clearSourcePhoto();
    const url = URL.createObjectURL(file);
    sourcePhotoRef.current = { file, url };
    setSourcePhotoUrl(url);
    void processPhoto(file);
  }

  function chooseTemplate(templateId: PortraitTemplateId) {
    if (!value?.stickerImageUrl || templateId === activeTemplateId) return;
    const nextPlacement = defaultTransform(templateId);
    setActiveTemplateId(templateId);
    updatePlacement(nextPlacement);
    paintSticker(nextPlacement);
    startCompose(value.stickerImageUrl, templateId, nextPlacement, false);
  }

  function resetPlacement() {
    const next = defaultTransform(activeTemplateId);
    scheduleCompose(next, activeTemplateId);
  }

  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!value || phase || drag.current) return;
    lifecycle.cancel();
    onBusyChangeRef.current?.(true);
    setSavingPoster(true);
    const bounds = event.currentTarget.getBoundingClientRect();
    drag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      start: placementRef.current,
      width: bounds.width,
      height: bounds.height,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const active = drag.current;
    if (!active || active.pointerId !== event.pointerId) return;
    const next = clampPlacement({
      ...active.start,
      centerX: active.start.centerX + (event.clientX - active.startX) / active.width,
      centerY: active.start.centerY + (event.clientY - active.startY) / active.height,
    });
    placementRef.current = next;
    if (dragFrame.current === null) {
      dragFrame.current = requestAnimationFrame(() => {
        dragFrame.current = null;
        const currentDrag = drag.current;
        if (currentDrag) paintDraggedSticker(placementRef.current, currentDrag.start, currentDrag.width, currentDrag.height);
      });
    }
  }

  function pointerUp(event: PointerEvent<HTMLDivElement>) {
    const active = drag.current;
    if (!active || active.pointerId !== event.pointerId) return;
    const next = clampPlacement({
      ...active.start,
      centerX: active.start.centerX + (event.clientX - active.startX) / active.width,
      centerY: active.start.centerY + (event.clientY - active.startY) / active.height,
    });
    drag.current = null;
    cancelDragFrame();
    updatePlacement(next);
    paintSticker(next);
    event.currentTarget.releasePointerCapture(event.pointerId);
    if (value?.stickerImageUrl && (
      next.centerX !== value.transform.centerX
      || next.centerY !== value.transform.centerY
      || next.width !== value.transform.width
      || next.rotation !== value.transform.rotation
    )) {
      scheduleCompose(next);
    } else {
      setSavingPoster(false);
      onBusyChangeRef.current?.(false);
    }
  }

  function pointerCancel(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointerId !== event.pointerId) return;
    drag.current = null;
    cancelDragFrame();
    const committed = value?.transform ?? placement;
    updatePlacement(committed);
    paintSticker(committed);
    setSavingPoster(false);
    onBusyChangeRef.current?.(false);
  }

  const selectedTemplate = activeTemplateId === "blue" ? blueTemplate : balloonTemplate;

  return (
    <section className={styles.editor} aria-label="生日主角照片">
      {value ? (
        <div className={styles.heading}>
          <strong>调整主角海报</strong>
          <button type="button" className={styles.remove} onClick={() => {
            cancelCurrentTask();
            setPreviewUrl("");
            setActiveTemplateId("balloon");
            updatePlacement(defaultTransform("balloon"));
            setError("");
            onChange(undefined);
          }}>移除</button>
        </div>
      ) : null}

      <input
        ref={inputRef}
        hidden
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={selectPhoto}
      />

      {!value ? (
        <>
          {sourcePhotoUrl ? (
            <div className={styles.processing}>
              <div className={`${styles.processingStage} ${phase ? styles.processingStageActive : ""}`}>
                <img className={styles.processingPhoto} src={sourcePhotoUrl} alt="已选择的照片" />
                {phase ? <span className={styles.processingScan} aria-hidden="true" /> : null}
              </div>
              <div className={styles.processingContent}>
                <strong role="status" aria-live="polite">{phase ? phaseLabel(phase) : "照片未处理完成"}</strong>
                {phase ? (
                  <div
                    className={styles.processingTrack}
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={phaseProgress(phase)}
                    aria-label="主角海报生成进度"
                  >
                    <i style={{ width: `${phaseProgress(phase)}%` }} />
                  </div>
                ) : null}
              </div>
              <div className={styles.processingActions}>
                {phase ? (
                  <button type="button" className={styles.cancelAction} onClick={cancelCurrentTask}>
                    取消处理
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      className={styles.retryAction}
                      onClick={() => {
                        if (sourcePhotoRef.current) void processPhoto(sourcePhotoRef.current.file);
                      }}
                    >
                      重新处理
                    </button>
                    <button
                      type="button"
                      className={styles.changeAction}
                      onClick={() => inputRef.current?.click()}
                    >
                      换一张照片
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <button type="button" className={styles.addPhoto} onClick={() => inputRef.current?.click()} disabled={Boolean(phase)}>
              <span>上传主角照片</span>
              <small>单人正面或半身照</small>
            </button>
          )}
          <p className={styles.localPrivacy}>原照仅在本机处理，不会上传。</p>
        </>
      ) : (
        <>
          <div
            className={styles.preview}
            onPointerDown={pointerDown}
            onPointerMove={pointerMove}
            onPointerUp={pointerUp}
            onPointerCancel={pointerCancel}
            aria-label="主角海报预览，可在画面上拖动人物"
          >
            {value.stickerImageUrl ? (
              <>
                <img className={styles.previewLayer} src={selectedTemplate.background.src} style={layerStyle(selectedTemplate.background)} alt="" />
                <img ref={stickerRef} className={`${styles.previewLayer} ${styles.previewSticker}`} src={value.stickerImageUrl} style={layerStyle(placement)} alt={`${recipientName || "TA"} 的生日主角海报预览`} />
                {selectedTemplate.foreground.map((layer) => (
                  <img key={layer.src} className={styles.previewLayer} src={layer.src} style={layerStyle(layer)} alt="" />
                ))}
              </>
            ) : previewUrl ? <img src={previewUrl} alt={`${recipientName || "TA"} 的生日主角海报预览`} /> : null}
            {phase ? (
              <div className={styles.previewBusy} role="status">
                <span>{phaseLabel(phase)}</span>
                <button type="button" onClick={cancelCurrentTask}>取消</button>
              </div>
            ) : null}
          </div>

          <fieldset className={styles.templates}>
            <legend>选择模板</legend>
            <div>
              {TEMPLATE_OPTIONS.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  aria-pressed={activeTemplateId === template.id}
                  className={activeTemplateId === template.id ? styles.templateSelected : ""}
                  onClick={() => chooseTemplate(template.id)}
                  disabled={Boolean(phase)}
                >
                  <span className={styles.templateImage}><img src={template.thumbnail} alt="" /></span>
                  <span><strong>{template.name}</strong><small>{template.description}</small></span>
                </button>
              ))}
            </div>
          </fieldset>

          <div className={styles.adjustments}>
            <label>
              <span>人物大小</span>
              <input
                type="range"
                min="0.38"
                max="0.76"
                step="0.01"
                value={placement.width}
                onChange={(event) => scheduleCompose(clampPlacement({ ...placement, width: Number(event.target.value) }))}
                disabled={Boolean(phase)}
              />
            </label>
            <p>可拖动调整人物位置</p>
            <div className={styles.adjustmentActions}>
              <button type="button" onClick={resetPlacement} disabled={Boolean(phase)}>重置</button>
              <button type="button" onClick={() => inputRef.current?.click()} disabled={Boolean(phase)}>换照片</button>
            </div>
          </div>
        </>
      )}

      {error ? <p className={styles.error} role="alert">{error}</p> : null}
    </section>
  );
}
