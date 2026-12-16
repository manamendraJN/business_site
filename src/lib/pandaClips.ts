/**
 * The panda video clips in public/video/ (see components/ui/PandaClip.astro).
 * width/height = size of the colour half of each stacked-alpha video.
 */
export const PANDA_CLIPS = {
  typing: { file: "panda-typing", width: 634, height: 900 },
  hero: { file: "panda-hero", width: 450, height: 1000 },
  pointing: { file: "panda-pointing", width: 546, height: 900 },
  thumbsup: { file: "panda-thumbsup", width: 532, height: 900 },
  thinking: { file: "panda-thinking", width: 540, height: 900 },
  walking: { file: "panda-walking", width: 980, height: 560 },
} as const;

export type PandaClipName = keyof typeof PANDA_CLIPS;
