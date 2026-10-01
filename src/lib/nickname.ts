export const MAX_NICKNAME_LENGTH = 5;

const segmenter = typeof Intl.Segmenter === "function"
  ? new Intl.Segmenter("zh", { granularity: "grapheme" })
  : null;

function characters(value: string): string[] {
  return segmenter
    ? Array.from(segmenter.segment(value), (part) => part.segment)
    : Array.from(value);
}

export function nicknameLength(value: string): number {
  return characters(value).length;
}

export function limitNickname(value: string): string {
  return characters(value).slice(0, MAX_NICKNAME_LENGTH).join("");
}
