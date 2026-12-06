import Image from "next/image";
import { FilingFooter } from "@/components/filing-footer";
import { PrimaryActionDecoration } from "@/components/primary-action-decoration/primary-action-decoration";
import type { OpeningContent, Person } from "@/lib/surprise-contract";
import styles from "./opening.module.css";

type OpeningProps = {
  recipient: Person;
  sender: Person;
  opening: OpeningContent;
  onOpen: () => void;
};

export function Opening({ recipient, sender, opening, onOpen }: OpeningProps) {
  return (
    <section
      className={styles.overlay}
      aria-labelledby="receiver-opening-title"
      aria-describedby="receiver-opening-description"
    >
      <div className={styles.frame}>
        <div className="sr-only">
          <h1 id="receiver-opening-title">{opening.title}</h1>
          <p id="receiver-opening-description">{opening.prompt}</p>
          <p>
            {sender.displayName} 送给 {recipient.displayName} 的生日惊喜
          </p>
        </div>

        <div className={styles.main}>
          <div className={styles.header}>
            <svg
              viewBox="0 0 280 86"
              fill="none"
              className={styles.logoSvg}
              role="img"
              aria-label="Ta-da!"
            >
              <path
                d="M16 30C33 20 55 14 78 13"
                stroke="#432818"
                strokeWidth="12.5"
                strokeLinecap="round"
              />
              <path
                d="M47 19C47 36 46 56 49 74"
                stroke="#432818"
                strokeWidth="12.5"
                strokeLinecap="round"
              />
              <path
                d="M98 44C91 40 81 43 77 52C73 61 78 72 88 72C96 72 103 65 104 54L104 45C104 55 105 66 109 71"
                stroke="#432818"
                strokeWidth="11.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M124 53C131 52 138 51.5 144 51.5"
                stroke="#432818"
                strokeWidth="9.5"
                strokeLinecap="round"
              />
              <path
                d="M180 44C173 40 163 44 159 53C155 62 160 72 170 72C178 72 184 64 185 54M188 15C186 35 184 55 187 71"
                stroke="#432818"
                strokeWidth="11.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M225 44C218 40 208 43 204 52C200 61 205 72 215 72C223 72 230 65 231 54L231 45C231 55 232 66 236 71"
                stroke="#432818"
                strokeWidth="11.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M261 17C259 31 256 44 254 54"
                stroke="#432818"
                strokeWidth="12"
                strokeLinecap="round"
              />
              <circle cx="250.5" cy="70.5" r="6.8" fill="#432818" />
            </svg>

            <p className={styles.tagline}>
              <span>超有仪式感的</span>
              <span className={styles.taglineAccent}>
                生日惊喜
                <svg viewBox="0 0 88 10" fill="none" className={styles.underline} aria-hidden="true">
                  <path d="M2 7.5C24 2.8 58 2 86 4.8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                </svg>
              </span>
              <svg viewBox="0 0 28 24" fill="none" className={styles.taglineSparkles} aria-hidden="true">
                <path
                  d="M11 2C11.8 6.8 13.4 8.4 18 9.2C13.4 10 11.8 11.6 11 16.4C10.2 11.6 8.6 10 4 9.2C8.6 8.4 10.2 6.8 11 2Z"
                  fill="#FFCE5C"
                />
                <path
                  d="M22.5 13C23 15.6 23.8 16.4 26.4 16.9C23.8 17.4 23 18.2 22.5 20.8C22 18.2 21.2 17.4 18.6 16.9C21.2 16.4 22 15.6 22.5 13Z"
                  fill="#FFBE3D"
                />
              </svg>
            </p>
          </div>

          <div className={styles.heroGroup}>
            <div className={styles.heroStage}>
              <svg viewBox="0 0 40 40" fill="none" className={styles.starSvg} aria-hidden="true">
                <path
                  d="M18.2 5.4C19 3.6 21.6 3.7 22.2 5.6L24.8 12.6C25.1 13.4 25.8 13.9 26.6 14L33.9 14.5C35.8 14.6 36.6 17 35.1 18.2L29.6 22.9C29 23.4 28.7 24.3 28.9 25.1L30.8 32.2C31.3 34.1 29.2 35.6 27.6 34.6L21.3 30.8C20.6 30.4 19.7 30.4 19 30.8L12.7 34.6C11.1 35.6 9 34.1 9.5 32.2L11.4 25.1C11.6 24.3 11.3 23.4 10.7 22.9L5.2 18.2C3.7 17 4.5 14.6 6.4 14.5L13.7 14C14.5 13.9 15.2 13.4 15.5 12.6L18.2 5.4Z"
                  fill="#FFD062"
                  stroke="#D4953A"
                  strokeWidth="2.1"
                  strokeLinejoin="round"
                />
              </svg>

              <svg viewBox="0 0 36 32" fill="none" className={styles.heartSvg} aria-hidden="true">
                <path
                  d="M18 29C18 29 5 20.8 5 11.8C5 7.4 8.3 4.2 12.3 4.2C15 4.2 17 5.7 18 7.8C19 5.7 21 4.2 23.7 4.2C27.7 4.2 31 7.4 31 11.8C31 20.8 18 29 18 29Z"
                  fill="#FA907B"
                  stroke="#DF705B"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
              </svg>

              <Image
                src="/assets/opening/receiver-opening-tada-v5-hd.webp"
                alt="Tada 从打开的珊瑚色蝴蝶结礼盒里开心地蹦出来"
                width={1297}
                height={1070}
                priority
                unoptimized
                className={styles.heroImage}
              />
            </div>

            <p className={styles.copy}>
              嘿！这里有一份属于你的<span>小惊喜</span>
            </p>
          </div>

          <div className={styles.ctaArea}>
            <button
              type="button"
              onClick={onOpen}
              className={styles.openButton}
              aria-label={`拆开看看：${sender.displayName} 送给 ${recipient.displayName} 的生日惊喜`}
            >
              <PrimaryActionDecoration />
              <span className={styles.buttonLabel}>拆开看看</span>
            </button>
          </div>
        </div>

        <div className={styles.footerArea}>
          <svg viewBox="0 0 36 32" fill="none" className={styles.footerGiftSvg} aria-hidden="true">
            <rect x="7" y="13" width="22" height="15" rx="3" stroke="#FA907B" strokeWidth="2.1" />
            <rect x="5" y="9" width="26" height="5" rx="2" stroke="#FA907B" strokeWidth="2.1" />
            <path d="M18 9V28" stroke="#FA907B" strokeWidth="2.1" />
            <path d="M18 9C15.5 4.2 10.8 4.4 11.4 7.8C11.8 9.2 15.2 9.2 18 9Z" stroke="#FA907B" strokeWidth="2" strokeLinejoin="round" />
            <path d="M18 9C20.5 4.2 25.2 4.4 24.6 7.8C24.2 9.2 20.8 9.2 18 9Z" stroke="#FA907B" strokeWidth="2" strokeLinejoin="round" />
          </svg>
          <FilingFooter className={styles.filingFooter} />
        </div>
      </div>
    </section>
  );
}
