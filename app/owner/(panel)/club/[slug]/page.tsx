import Link from "next/link";
import { notFound } from "next/navigation";
import { OwnerClubIssueForm } from "@/components/owner-club-issue-form";
import { getClubIssue, issueMonthLabel } from "@/lib/catalog/club-issues";
import { loadClubIssues } from "@/lib/catalog/shop-db";

export const dynamic = "force-dynamic";

export default async function OwnerEditClubIssuePage({ params }: PageProps<"/owner/club/[slug]">) {
  const { slug } = await params;
  await loadClubIssues();
  const issue = getClubIssue(slug);
  if (!issue) notFound();

  return (
    <div>
      <Link href="/owner/club" className="text-sm text-chocolate-soft hover:text-pink-deep">
        ← Mail Club issues
      </Link>
      <h1 className="page-title mt-3">Edit {issueMonthLabel(issue)}</h1>
      <OwnerClubIssueForm
        initial={{
          slug: issue.slug,
          monthLabel: issueMonthLabel(issue),
          number: issue.number,
          titleEn: issue.titleEn ?? "",
          bodyEn: issue.bodyEn ?? "",
          media: issue.images,
          builtIn: issue.builtIn,
        }}
      />
    </div>
  );
}
