import type { Metadata } from "next";
import { cookies } from "next/headers";
import { MANAGER_COOKIE_NAME, persistence } from "@/lib/persistence";
import { ManageControls } from "./manage-controls";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "管理生日惊喜 | Ta-da!",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

export default async function ManagePublicationPage({
  params,
}: {
  params: Promise<{ publicationId: string }>;
}) {
  const { publicationId } = await params;
  const managerToken = (await cookies()).get(MANAGER_COOKIE_NAME)?.value;
  const publication = await persistence().service.getManaged(publicationId, managerToken);

  if (!publication) {
    return (
      <main className="mx-auto flex min-h-[100dvh] w-full max-w-[430px] items-center px-5 py-8">
        <section className="w-full rounded-[var(--radius-lg)] border border-[var(--ui-line)] bg-[var(--paper)] p-7 text-center shadow-[var(--shadow-raised)]">
          <h1 className="text-2xl font-bold tracking-[-0.02em] text-[var(--color-ink-strong)]">无法管理这份惊喜</h1>
          <p className="mt-3 text-sm font-medium leading-6 text-[var(--muted)]">
            请使用发布时的浏览器打开管理入口；清除浏览器数据后暂无法找回管理权。
          </p>
          <div className="mt-6 grid gap-3">
            <a
              href="/create/works"
              className="flex min-h-[var(--btn-height-lg)] w-full items-center justify-center rounded-[var(--radius-round)] bg-[var(--coral-action)] px-5 text-[length:var(--btn-font-lg)] font-bold text-[var(--on-dark)] shadow-[var(--btn-shadow-primary)]"
            >
              回到我的作品
            </a>
            <a
              href="/create"
              className="flex min-h-[var(--btn-height-lg)] w-full items-center justify-center rounded-[var(--radius-round)] border border-[var(--ui-line)] bg-[var(--paper)] px-5 text-[length:var(--btn-font-lg)] font-semibold text-[var(--color-ink)]"
            >
              准备一份新惊喜
            </a>
          </div>
        </section>
      </main>
    );
  }

  const inactive = publication.status !== "active";
  return (
    <main className="mx-auto flex min-h-[100dvh] w-full max-w-[430px] items-center px-5 py-8">
      <section className="w-full rounded-[var(--radius-lg)] border border-[var(--ui-line)] bg-[var(--paper)] p-7 shadow-[var(--shadow-raised)]">
        <h1 className="text-2xl font-bold tracking-[-0.02em] text-[var(--color-ink-strong)]">管理这份惊喜</h1>
        <p className="mt-2.5 text-sm font-medium leading-6 text-[var(--muted)]">
          {publication.status === "deleted"
            ? "这份惊喜已永久删除。"
            : publication.status === "deleting"
              ? "公开访问已停止，内容和照片正在清理中。"
            : inactive
              ? "这份惊喜已经收起来了。"
              : `有效期至 ${new Date(publication.expiresAt).toLocaleDateString("zh-CN")}。`}
        </p>
        {publication.status !== "deleted" ? <ManageControls publicationId={publication.id} initialStatus={publication.status} /> : null}
        <p className="mt-4 text-center text-xs leading-5 text-[var(--muted)]">
          修改草稿并重新发布会生成新链接，不影响已发送的版本。
        </p>
        <div className="mt-4 flex items-center justify-center gap-6">
          <a href="/create" className="flex min-h-[var(--btn-height-md)] items-center justify-center text-[length:var(--btn-font-md)] font-semibold text-[var(--color-ink)] underline decoration-1 underline-offset-4">
            继续修改草稿
          </a>
          <a href="/create/works" className="flex min-h-[var(--btn-height-md)] items-center justify-center text-[length:var(--btn-font-md)] font-semibold text-[var(--color-ink)] underline decoration-1 underline-offset-4">
            返回我的作品
          </a>
        </div>
      </section>
    </main>
  );
}
