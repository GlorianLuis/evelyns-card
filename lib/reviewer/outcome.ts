// one finished (or failed) reviewer, shown as a tab in the result view
export type ReviewerOutcome =
  | { ok: true; title: string; html: string; notes: string; truncated: boolean; modelLabel: string }
  | { ok: false; title: string; error: string };

export function reviewerTitle(fileNames: string[]): string {
  if (fileNames.length === 1) return `${fileNames[0].replace(/\.pdf$/i, "")} - reviewer`;
  return `${fileNames.length} lessons - reviewer`;
}
