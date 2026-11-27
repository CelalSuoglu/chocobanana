import { requireOwner } from "@/lib/auth/session";
import { buildSalesReportPdf } from "@/lib/reports/pdf";
import { loadSalesReport, parsePeriod, salesReportCsv } from "@/lib/reports/sales";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Owner-only download of a period's sales: ?format=csv|pdf&year=2026&month=11 */
export async function GET(request: Request) {
  await requireOwner();
  const url = new URL(request.url);
  const period = parsePeriod({
    year: url.searchParams.get("year"),
    month: url.searchParams.get("month"),
  });
  const report = await loadSalesReport(period);
  const stem = `chocobanana-sales-${period.year}${period.month ? `-${String(period.month).padStart(2, "0")}` : ""}`;
  const headers = { "Cache-Control": "private, no-store" };

  if (url.searchParams.get("format") === "pdf") {
    const pdf = await buildSalesReportPdf(report);
    return new Response(new Blob([pdf as BlobPart], { type: "application/pdf" }), {
      headers: { ...headers, "Content-Disposition": `attachment; filename="${stem}.pdf"` },
    });
  }
  return new Response(salesReportCsv(report), {
    headers: {
      ...headers,
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${stem}.csv"`,
    },
  });
}
