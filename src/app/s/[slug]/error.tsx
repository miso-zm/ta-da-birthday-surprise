"use client";

import { PrimaryButton } from "@/features/shared/placeholders";

export default function SurpriseError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[100dvh] w-full max-w-[430px] items-center px-5 py-8">
      <section className="w-full rounded-[var(--radius-lg)] border border-[var(--ui-line)] bg-[var(--paper)] p-7 text-center shadow-[var(--shadow-raised)]">
        <h1 className="text-2xl font-bold tracking-[-0.02em] text-[var(--color-ink-strong)]">惊喜暂时没能打开</h1>
        <p className="mt-3 text-sm font-medium leading-6 text-[var(--muted)]">
          内容还好好地保存着，请稍后重试。
        </p>
        <PrimaryButton onClick={reset}>
          重新加载
        </PrimaryButton>
      </section>
    </main>
  );
}
