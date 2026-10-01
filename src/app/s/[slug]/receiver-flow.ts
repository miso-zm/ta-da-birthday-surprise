import type { ReceiverStep } from "@/lib/surprise-contract";

export function getReceiverSteps(hasUnlock: boolean, hasGift: boolean): ReceiverStep[] {
  const steps: ReceiverStep[] = ["opening"];
  if (hasUnlock) steps.push("unlock");
  steps.push("memory", hasGift ? "gift" : "share");
  return steps;
}
