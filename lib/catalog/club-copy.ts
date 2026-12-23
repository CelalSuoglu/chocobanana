import type { ClubIssue } from "@/lib/catalog/club-issues";
import type { Dictionary } from "@/lib/i18n/get-dictionary";

/**
 * Per-issue text. Owner-written text (English) wins when set; built-in issues
 * otherwise use messages.mailClub so every language has them.
 */
export function clubIssueCopy(dict: Dictionary, issue: ClubIssue) {
  const m = dict.mailClub;
  const builtIn =
    issue.copy === "january"
      ? { title: m.januaryTitle, body: m.januaryBody, alt: m.januaryAlt }
      : issue.copy === "december"
        ? { title: m.insideTitle, body: m.insideBody, alt: m.insideAltContents }
        : null;
  const title = issue.titleEn?.trim() || builtIn?.title || "";
  const body = issue.bodyEn?.trim() || builtIn?.body || "";
  return { title, body, alt: issue.titleEn?.trim() || builtIn?.alt || title };
}
