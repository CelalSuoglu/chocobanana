import type { ClubIssue } from "@/lib/catalog/club-issues";
import type { Dictionary } from "@/lib/i18n/get-dictionary";

/** Per-issue text, kept in messages.mailClub so every language has it. */
export function clubIssueCopy(dict: Dictionary, issue: ClubIssue) {
  const m = dict.mailClub;
  if (issue.copy === "january") {
    return { title: m.januaryTitle, body: m.januaryBody, alt: m.januaryAlt };
  }
  return { title: m.insideTitle, body: m.insideBody, alt: m.insideAltContents };
}
