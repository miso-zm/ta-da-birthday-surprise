import type { Surprise } from "@/lib/surprise-contract";

export const demoSurprise: Surprise = {
  id: "demo-mia-2026",
  slug: "mia-birthday",
  recipient: { displayName: "章鱼小姐" },
  sender: { displayName: "曾小米" },
  opening: {
    templateId: "warm-letter",
    title: "章鱼小姐，生日快乐！",
    prompt: "曾小米 留了一段想对你说的话，还有一份小礼物，等你亲手打开。",
  },
  unlock: {
    kind: "blow-candles",
  },
  memory: {
    kind: "scrapbook",
    scrapbook: {
      templateId: "one-photo",
      description: "“希望你一切都好，希望所有俗套的祝福语，都在你身上灵验。”",
      slots: [{
        id: "memory-1",
        imageUrl: "/assets/demo/portfolio-scrapbook-v2.webp",
        transform: { x: 0, y: 0, scale: 1 },
      }],
    },
  },
  gift: {
    kind: "link",
    title: "",
    description: "",
    // Keep the selected reveal step; the real redemption link is not public.
    externalUrl: "",
  },
  share: {
    title: "章鱼小姐 的生日惊喜",
    text: "曾小米 准备了一份生日惊喜，想和你分享。",
  },
  portrait: {
    templateId: "balloon",
    imageUrl: "/assets/demo/portfolio-portrait-v2.webp",
  },
};

export function getDemoSurprise(slug: string): Surprise | null {
  return slug === demoSurprise.slug ? demoSurprise : null;
}
