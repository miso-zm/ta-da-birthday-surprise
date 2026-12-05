import type { ButtonHTMLAttributes, ReactNode } from "react";
import { PrimaryActionDecoration } from "@/components/primary-action-decoration/primary-action-decoration";
import styles from "./placeholders.module.css";

export function StageCard({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="w-full px-1 py-1" aria-label={label}>
      <span className="sr-only">{label}</span>
      {children}
    </section>
  );
}

type PrimaryButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type"> & {
  children: ReactNode;
  decorated?: boolean;
};

export function PrimaryButton({
  children,
  className = "",
  decorated = false,
  ...props
}: PrimaryButtonProps) {
  return (
    <button
      type="button"
      {...props}
      className={`${styles.primaryButton} ${className}`}
    >
      {decorated ? <PrimaryActionDecoration /> : null}
      <span className={styles.label}>{children}</span>
    </button>
  );
}
