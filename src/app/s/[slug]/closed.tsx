import Link from "next/link";

export function SurpriseClosed() {
  return (
    <main className="mx-auto flex min-h-[100dvh] w-full max-w-[430px] items-center px-5 py-8">
      <section className="w-full rounded-[var(--radius-lg)] border border-[var(--ui-line)] bg-[var(--paper)] p-7 text-center shadow-[var(--shadow-raised)]">
        <h1 className="text-2xl font-bold tracking-[-0.02em] text-[var(--color-ink-strong)]">这份惊喜已经收起来了</h1>
        <p className="mt-3 text-sm font-medium leading-6 text-[var(--muted)]">
          它可能已经到期，或者送礼人选择了撤回。
        </p>
        <Link
          href="/create"
          className="mt-6 flex min-h-[var(--btn-height-lg)] w-full items-center justify-center rounded-[var(--radius-round)] border border-[var(--ui-line)] bg-[var(--paper)] px-5 text-[length:var(--btn-font-lg)] font-semibold text-[var(--color-ink)]"
        >
          我也想做一份
        </Link>
      </section>
    </main>
  );
}
