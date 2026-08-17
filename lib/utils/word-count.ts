import { MAX_CONCEPT_NOTE_SUMMARY_WORDS } from "@/lib/constants";

/** Fixed ~2-page editor: scroll inside the box instead of growing with content. */
export const CONCEPT_NOTE_SUMMARY_TEXTAREA_CLASS =
  "h-72 max-h-72 field-sizing-fixed resize-none overflow-y-auto overflow-x-hidden leading-6";

/** Fluid read-only summary panel for detail/review views. */
export const CONCEPT_NOTE_SUMMARY_PANEL_CLASS =
  "rounded-xl border border-border/50 bg-slate-50/50 dark:bg-slate-900/20 p-5 sm:p-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300 w-full max-w-none overflow-hidden space-y-4";

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export function getSummaryWordCountStatus(
  wordCount: number,
  maxWords: number = MAX_CONCEPT_NOTE_SUMMARY_WORDS,
) {
  const isOverLimit = wordCount > maxWords;
  const overBy = wordCount - maxWords;
  const remaining = Math.max(0, maxWords - wordCount);

  return {
    isOverLimit,
    badgeLabel: `${wordCount} words`,
    hintLabel: isOverLimit
      ? `${overBy} word${overBy === 1 ? "" : "s"} over the ~2-page limit (${maxWords} words)`
      : `${remaining} word${remaining === 1 ? "" : "s"} remaining`,
  };
}
