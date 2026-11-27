import Link from "next/link";
import { isDatabaseConfigured } from "@/lib/db";
import {
  formatCad,
  loadSalesReport,
  monthName,
  parsePeriod,
  type ReportTotals,
} from "@/lib/reports/sales";

export const dynamic = "force-dynamic";

function TotalsCells({ t }: { t: ReportTotals }) {
  return (
    <>
      <td className="py-2 text-end">{t.orders}</td>
      <td className="py-2 text-end">{formatCad(t.subtotalCents - t.discountCents)}</td>
      <td className="py-2 text-end">{formatCad(t.shippingCents)}</td>
      <td className="py-2 text-end">{formatCad(t.taxCents)}</td>
      <td className="py-2 text-end font-medium">{formatCad(t.totalCents)}</td>
    </>
  );
}

const TOTAL_HEADERS = ["Orders", "Sales", "Shipping", "Tax", "Total"];

export default async function OwnerReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; month?: string }>;
}) {
  const query = await searchParams;
  const period = parsePeriod({ year: query.year, month: query.month });
  if (!isDatabaseConfigured()) {
    return <p className="owner-muted">Database is not configured.</p>;
  }
  const report = await loadSalesReport(period);
  const qs = `year=${period.year}${period.month ? `&month=${period.month}` : ""}`;
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: thisYear - 2025 + 2 }, (_, i) => 2025 + i);

  const cards: [string, string][] = [
    ["Gross receipts", formatCad(report.sales.totalCents)],
    ["Paid orders", String(report.sales.orders)],
    ["Product sales after discounts", formatCad(report.sales.subtotalCents - report.sales.discountCents)],
    ["Shipping charged", formatCad(report.sales.shippingCents)],
    ["Sales tax collected", formatCad(report.sales.taxCents)],

  ];

  return (
    <div>
      <h1 className="page-title">Invoices &amp; tax reports</h1>
      <p className="mt-1 max-w-2xl text-sm text-chocolate-soft">
        Sales for your tax return and accountant, in Canadian dollars and Montréal time. Every paid
        order has its own invoice PDF below.
      </p>

      <form method="get" className="mt-6 flex flex-wrap items-end gap-3">
        <label className="text-sm">
          <span className="mb-1 block text-xs uppercase tracking-wider text-chocolate-soft">Year</span>
          <select name="year" defaultValue={period.year} className="owner-input">
            {years.map((year) => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs uppercase tracking-wider text-chocolate-soft">Month</span>
          <select name="month" defaultValue={period.month ?? ""} className="owner-input">
            <option value="">Whole year</option>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => (
              <option key={month} value={month}>{monthName(month)}</option>
            ))}
          </select>
        </label>
        <button type="submit" className="owner-btn">Show</button>
        <span className="flex-1" />
        <a href={`/owner/reports/export?format=pdf&${qs}`} className="owner-btn owner-btn-primary">
          Download PDF report
        </a>
        <a href={`/owner/reports/export?format=csv&${qs}`} className="owner-btn">
          Download CSV (Excel)
        </a>
      </form>

      <h2 className="mt-8 font-serif text-2xl text-chocolate">{report.label}</h2>
      {report.excluded > 0 ? (
        <p className="mt-1 text-xs text-chocolate-soft">
          {report.excluded} test or fully refunded {report.excluded === 1 ? "order is" : "orders are"} left out.
        </p>
      ) : null}
      <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map(([label, value]) => (
          <div key={label} className="owner-card p-4">
            <dt className="text-xs uppercase tracking-wider text-chocolate-soft">{label}</dt>
            <dd className="mt-1 font-serif text-2xl text-chocolate">{value}</dd>
          </div>
        ))}
      </dl>

      {!period.month ? (
        <section className="mt-10">
          <h3 className="font-serif text-xl text-chocolate">By month</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[34rem] text-sm">
              <thead className="text-xs uppercase tracking-wider text-chocolate-soft">
                <tr className="border-b border-line">
                  <th className="py-2 text-start">Month</th>
                  {TOTAL_HEADERS.map((h) => <th key={h} className="py-2 text-end">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {report.byMonth.map((m) => (
                  <tr key={m.month} className="border-b border-line/60">
                    <td className="py-2">
                      <Link href={`/owner/reports?year=${period.year}&month=${m.month}`} className="hover:underline">
                        {m.label}
                      </Link>
                    </td>
                    <TotalsCells t={m.totals} />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <section className="mt-10 grid gap-10 lg:grid-cols-2">
        <div>
          <h3 className="font-serif text-xl text-chocolate">By customer location</h3>
          <p className="mt-1 text-xs text-chocolate-soft">
            Province matters for GST/HST/QST once you register (from CA$30,000 a year in sales).
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[30rem] text-sm">
              <thead className="text-xs uppercase tracking-wider text-chocolate-soft">
                <tr className="border-b border-line">
                  <th className="py-2 text-start">Region</th>
                  {TOTAL_HEADERS.map((h) => <th key={h} className="py-2 text-end">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {report.byRegion.length === 0 ? (
                  <tr><td colSpan={6} className="py-3 text-chocolate-soft">No sales in this period.</td></tr>
                ) : (
                  report.byRegion.map((r) => (
                    <tr key={r.region} className="border-b border-line/60">
                      <td className="py-2">{r.region}</td>
                      <TotalsCells t={r.totals} />
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
        <div>
          <h3 className="font-serif text-xl text-chocolate">By product</h3>
          <table className="mt-3 w-full text-sm">
            <thead className="text-xs uppercase tracking-wider text-chocolate-soft">
              <tr className="border-b border-line">
                <th className="py-2 text-start">Product</th>
                <th className="py-2 text-end">Qty</th>
                <th className="py-2 text-end">Amount</th>
              </tr>
            </thead>
            <tbody>
              {report.byProduct.map((p) => (
                <tr key={p.name} className="border-b border-line/60">
                  <td className="py-2">{p.name}</td>
                  <td className="py-2 text-end">{p.quantity}</td>
                  <td className="py-2 text-end">{formatCad(p.amountCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-10">
        <h3 className="font-serif text-xl text-chocolate">Orders and invoices</h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[44rem] text-sm">
            <thead className="text-xs uppercase tracking-wider text-chocolate-soft">
              <tr className="border-b border-line">
                <th className="py-2 text-start">Date</th>
                <th className="py-2 text-start">Order</th>
                <th className="py-2 text-start">Customer</th>
                <th className="py-2 text-start">Where</th>
                <th className="py-2 text-end">Total</th>
                <th className="py-2 text-end">Invoice</th>
              </tr>
            </thead>
            <tbody>
              {report.orders.length === 0 ? (
                <tr><td colSpan={6} className="py-3 text-chocolate-soft">No orders in this period.</td></tr>
              ) : (
                report.orders.map((o) => (
                  <tr key={o.id} className="border-b border-line/60">
                    <td className="py-2">{o.date}</td>
                    <td className="py-2">
                      <Link href={`/owner/orders/${o.id}`} className="hover:underline">{o.number}</Link>
                      {o.status === "REFUNDED" ? (
                        <span className="ms-2 text-xs uppercase text-chocolate-soft">Refunded</span>
                      ) : null}
                    </td>
                    <td className="py-2">{o.customerName || o.customerEmail}</td>
                    <td className="py-2">{[o.country, o.province].filter(Boolean).join("-")}</td>
                    <td className="py-2 text-end">{formatCad(o.totalCents)}</td>
                    <td className="py-2 text-end">
                      <a href={`/owner/orders/${o.id}/invoice`} target="_blank" rel="noreferrer" className="hover:underline">
                        View
                      </a>
                      {" · "}
                      <a href={`/owner/orders/${o.id}/invoice?download=1`} className="hover:underline">
                        PDF
                      </a>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <p className="mt-10 max-w-2xl text-xs leading-relaxed text-chocolate-soft">
        For the tax return you will also need your expenses: Stripe fees (Stripe Dashboard → Reports →
        Balance), postage receipts from Canada Post, printing and supplies. This page covers income only.
      </p>
    </div>
  );
}
