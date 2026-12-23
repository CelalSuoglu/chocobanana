/**
 * Monthly Snail Mail Club envelopes shown on the club page. A package bought
 * from an issue's page starts with that envelope.
 * Built-in issues live here; the owner adds, edits and hides issues in the
 * owner panel (ClubIssue table), loaded by loadShopProducts().
 */
export type ClubIssue = {
  /** URL segment, e.g. january-2027. */
  slug: string;
  number: number;
  year: number;
  month: number;
  /** Copy keys in messages.mailClub (built-in issues). */
  copy?: "december" | "january";
  /** Owner-written English text; used in every language when set. */
  titleEn?: string;
  bodyEn?: string;
  /** Ordered photo and video URLs. */
  images: string[];
  /** Hidden from the club page and no longer sold. */
  hidden?: boolean;
  builtIn?: boolean;
};

export const BUILT_IN_CLUB_ISSUES: readonly ClubIssue[] = [
  {
    slug: "december-2026",
    number: 1,
    year: 2026,
    month: 12,
    copy: "december",
    images: ["/mail-club/december-envelope.jpg", "/mail-club/december-inside.jpg"],
    builtIn: true,
  },
  {
    slug: "january-2027",
    number: 2,
    year: 2027,
    month: 1,
    copy: "january",
    images: ["/mail-club/january-inside.jpg"],
    builtIn: true,
  },
];

/** Built-in issues merged with owner rows, oldest month first. */
let allIssues: ClubIssue[] = [...BUILT_IN_CLUB_ISSUES];

export function setClubIssues(issues: ClubIssue[]): void {
  allIssues = issues;
}

function byMonth(a: ClubIssue, b: ClubIssue): number {
  return a.year * 12 + a.month - (b.year * 12 + b.month);
}

/** Every issue, hidden ones included (for order lookups and the owner panel). */
export function allClubIssues(): ClubIssue[] {
  return [...allIssues].sort(byMonth);
}

/** Issues shown and sold on the site. */
export function listClubIssues(): ClubIssue[] {
  return allClubIssues().filter((issue) => !issue.hidden);
}

/** "2027-01": the month a package starts with, kept in the product id. */
export function issueStartKey(issue: Pick<ClubIssue, "year" | "month">): string {
  return `${issue.year}-${String(issue.month).padStart(2, "0")}`;
}

export function getClubIssue(slug: string): ClubIssue | undefined {
  return allIssues.find((issue) => issue.slug === slug);
}

export function getClubIssueByStartKey(startKey: string): ClubIssue | undefined {
  return allIssues.find((issue) => issueStartKey(issue) === startKey);
}

export function issueMonthLabel(
  issue: Pick<ClubIssue, "year" | "month">,
  locale = "en",
): string {
  return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(issue.year, issue.month - 1, 15)),
  );
}

export function issueSlugFor(year: number, month: number): string {
  const name = new Intl.DateTimeFormat("en", { month: "long", timeZone: "UTC" })
    .format(new Date(Date.UTC(year, month - 1, 15)))
    .toLowerCase();
  return `${name}-${year}`;
}
