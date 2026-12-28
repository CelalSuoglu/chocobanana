import Link from "next/link";
import { allClubIssues, issueMonthLabel } from "@/lib/catalog/club-issues";
import { loadClubIssues } from "@/lib/catalog/shop-db";
import { firstPhoto } from "@/lib/media";
import { saveIssueStockAction, setClubIssueActiveAction } from "@/lib/owner/shop-actions";
import { clubIssueStockKey, getStockLevels } from "@/lib/catalog/stock";

export const dynamic = "force-dynamic";

export default async function OwnerClubPage() {
  await loadClubIssues();
  const issues = allClubIssues();
  const stock = await getStockLevels();

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Mail Club issues</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-chocolate-soft">
            Each issue is a card on the Snail Mail Club page. Packages bought from an issue start
            with that envelope; prices stay the same (CA$12 a month in Canada). Hide an issue when
            its month is over so it is no longer sold. Envelopes left goes down by one for each
            package sold; at 0 the issue shows &ldquo;Sold out&rdquo;, and from 5 down
            &ldquo;Only N left&rdquo;. Leave it empty for unlimited.
          </p>
        </div>
        <Link href="/owner/club/new" className="btn-primary btn-inline">
          Add issue
        </Link>
      </div>

      <ul className="mt-8 grid gap-3">
        {issues.map((issue) => {
          const left = stock.get(clubIssueStockKey(issue.slug));
          return (
          <li key={issue.slug} className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-paper p-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- small owner thumbnail */}
            <img src={firstPhoto(issue.images)} alt="" className="h-16 w-16 rounded-lg object-cover" />
            <div className="min-w-[180px] flex-1">
              <p className="font-medium text-chocolate">
                Issue {String(issue.number).padStart(2, "0")} · {issueMonthLabel(issue)}
                {issue.hidden ? (
                  <span className="ms-2 rounded-full bg-line px-2 py-0.5 text-xs text-chocolate-soft">Hidden</span>
                ) : null}
              </p>
              <p className="text-xs text-chocolate-soft">
                {issue.titleEn || "Built-in text (translated)"} · {issue.images.length} photo/video
                {left === 0 ? " · Sold out" : left !== undefined ? ` · ${left} envelopes left` : ""}
              </p>
            </div>
            <form action={saveIssueStockAction} className="flex items-center gap-2">
              <span className="text-xs text-chocolate-soft">Envelopes left</span>
              <input type="hidden" name="slug" value={issue.slug} />
              <input
                name="stock"
                inputMode="numeric"
                defaultValue={left === undefined ? "" : String(left)}
                placeholder="∞"
                aria-label="Envelopes left"
                title="Envelopes left (0 = sold out, empty = unlimited)"
                className="owner-input w-20 text-center"
              />
              <button type="submit" className="btn-secondary btn-inline !px-3 !py-1.5 text-xs">
                Save
              </button>
            </form>
            <form action={saveIssueStockAction}>
              <input type="hidden" name="slug" value={issue.slug} />
              <input type="hidden" name="stock" value={left === 0 ? "" : "0"} />
              <button type="submit" className="btn-secondary btn-inline !px-3 !py-1.5 text-xs">
                {left === 0 ? "Back in stock" : "Mark sold out"}
              </button>
            </form>
            <div className="flex items-center gap-2">
              <Link href={`/owner/club/${issue.slug}`} className="btn-secondary btn-inline !px-3 !py-1.5 text-xs">
                Edit
              </Link>
              <form action={setClubIssueActiveAction}>
                <input type="hidden" name="slug" value={issue.slug} />
                <input type="hidden" name="active" value={issue.hidden ? "1" : "0"} />
                <button type="submit" className="btn-secondary btn-inline !px-3 !py-1.5 text-xs">
                  {issue.hidden ? "Show" : "Hide"}
                </button>
              </form>
            </div>
          </li>
          );
        })}
      </ul>
    </div>
  );
}
