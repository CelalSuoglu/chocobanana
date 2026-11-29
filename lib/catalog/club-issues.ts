/**
 * Monthly Snail Mail Club envelopes shown on the club page. A package bought
 * from an issue's page starts with that envelope. Add the next month here.
 */
export type ClubIssue = {
  /** URL segment, e.g. january-2027. */
  slug: string;
  number: number;
  year: number;
  month: number;
  /** Copy keys in messages.mailClub. */
  copy: "december" | "january";
  images: string[];
};

export const CLUB_ISSUES: readonly ClubIssue[] = [
  {
    slug: "december-2026",
    number: 1,
    year: 2026,
    month: 12,
    copy: "december",
    images: ["/mail-club/december-envelope.jpg", "/mail-club/december-inside.jpg"],
  },
  {
    slug: "january-2027",
    number: 2,
    year: 2027,
    month: 1,
    copy: "january",
    images: ["/mail-club/january-inside.jpg"],
  },
];

/** "2027-01": the month a package starts with, kept in the product id. */
export function issueStartKey(issue: Pick<ClubIssue, "year" | "month">): string {
  return `${issue.year}-${String(issue.month).padStart(2, "0")}`;
}

export function getClubIssue(slug: string): ClubIssue | undefined {
  return CLUB_ISSUES.find((issue) => issue.slug === slug);
}

export function issueMonthLabel(
  issue: Pick<ClubIssue, "year" | "month">,
  locale = "en",
): string {
  return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(issue.year, issue.month - 1, 15)),
  );
}
