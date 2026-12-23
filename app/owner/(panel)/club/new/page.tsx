import Link from "next/link";
import { OwnerClubIssueForm } from "@/components/owner-club-issue-form";
import { allClubIssues } from "@/lib/catalog/club-issues";
import { loadClubIssues } from "@/lib/catalog/shop-db";

export const dynamic = "force-dynamic";

export default async function OwnerNewClubIssuePage() {
  await loadClubIssues();
  const issues = allClubIssues();
  const last = issues[issues.length - 1];
  const suggested = last
    ? {
        year: last.month === 12 ? last.year + 1 : last.year,
        month: last.month === 12 ? 1 : last.month + 1,
        number: Math.max(...issues.map((issue) => issue.number)) + 1,
      }
    : { year: 2027, month: 2, number: 3 };

  return (
    <div>
      <Link href="/owner/club" className="text-sm text-chocolate-soft hover:text-pink-deep">
        ← Mail Club issues
      </Link>
      <h1 className="page-title mt-3">Add issue</h1>
      <OwnerClubIssueForm suggested={suggested} />
    </div>
  );
}
