import "server-only";

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import PDFDocument from "pdfkit";

import { BUSINESS } from "@/lib/legal/business";
import { formatCad, type ReportTotals, type SalesReport } from "@/lib/reports/sales";

const CHOCOLATE = "#4B281B";
const SOFT = "#8A6254";
const LINE = "#E5D3A8";
const WASH = "#FFF4CC";

/** A one-file summary of a period's sales for a tax return or an accountant. */
export async function buildSalesReportPdf(report: SalesReport): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 48, bufferPages: true });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(new Uint8Array(Buffer.concat(chunks))));
    doc.on("error", reject);
    try {
      draw(doc, report);
      doc.end();
    } catch (error) {
      reject(error instanceof Error ? error : new Error("report_pdf_failed"));
    }
  });
}

function draw(doc: PDFKit.PDFDocument, report: SalesReport) {
  const regularFile = path.join(process.cwd(), "assets/fonts/NotoSans-Regular.ttf");
  const boldFile = path.join(process.cwd(), "assets/fonts/NotoSans-Bold.ttf");
  const hasFonts = existsSync(regularFile) && existsSync(boldFile);
  const regular = hasFonts ? "NotoSans" : "Helvetica";
  const bold = hasFonts ? "NotoSans-Bold" : "Helvetica-Bold";
  if (hasFonts) {
    doc.registerFont(regular, regularFile);
    doc.registerFont(bold, boldFile);
  }
  const left = 48;
  const right = doc.page.width - 48;
  const width = right - left;

  const logo = path.join(process.cwd(), "public", "logo.jpg");
  if (existsSync(logo)) doc.image(readFileSync(logo), left, 44, { fit: [56, 56] });
  doc.fillColor(CHOCOLATE).font(bold).fontSize(20).text("Sales report", left + 70, 48);
  doc.font(regular).fontSize(11).fillColor(SOFT).text(report.label, left + 70, 74);

  doc.font(regular).fontSize(9).fillColor(SOFT);
  const seller = [
    `${BUSINESS.tradeName} — ${BUSINESS.sellerName}`,
    BUSINESS.mailingAddress,
    BUSINESS.email,
    `Generated ${new Intl.DateTimeFormat("en-CA", { dateStyle: "long", timeStyle: "short", timeZone: "America/Toronto" }).format(report.generatedAt)} · amounts in CAD`,
  ].filter(Boolean);
  doc.text(seller.join("\n"), left, 112, { width });

  let y = 180;
  const heading = (title: string) => {
    if (y > doc.page.height - 140) {
      doc.addPage();
      y = 48;
    }
    doc.font(bold).fontSize(12).fillColor(CHOCOLATE).text(title, left, y);
    y += 20;
  };

  // Summary box
  heading("Summary");
  const summary: [string, string][] = [
    ["Paid orders kept", String(report.sales.orders)],
    ["Product sales (before discounts)", formatCad(report.sales.subtotalCents)],
    ["Discounts given", `-${formatCad(report.sales.discountCents)}`],
    ["Shipping charged", formatCad(report.sales.shippingCents)],
    ["Sales tax collected", formatCad(report.sales.taxCents)],
    ["Gross receipts (total charged)", formatCad(report.sales.totalCents)],
    ["Refunded orders (not included above)", `${report.refunds.orders} · ${formatCad(report.refunds.totalCents)}`],
  ];
  doc.rect(left, y - 4, width, summary.length * 18 + 10).fill(WASH);
  for (const [label, value] of summary) {
    const strong = label.startsWith("Gross");
    doc.font(strong ? bold : regular).fontSize(10).fillColor(CHOCOLATE);
    doc.text(label, left + 10, y, { width: width - 180 });
    doc.text(value, right - 170, y, { width: 160, align: "right" });
    y += 18;
  }
  y += 18;

  const table = (
    title: string,
    columns: { label: string; width: number; align?: "left" | "right" }[],
    rows: string[][],
  ) => {
    heading(title);
    const drawHeader = () => {
      let x = left;
      doc.font(regular).fontSize(8).fillColor(SOFT);
      for (const column of columns) {
        doc.text(column.label.toUpperCase(), x, y, { width: column.width - 6, align: column.align ?? "left" });
        x += column.width;
      }
      y += 14;
      doc.moveTo(left, y - 3).lineTo(right, y - 3).strokeColor(LINE).lineWidth(0.8).stroke();
    };
    drawHeader();
    for (const row of rows) {
      if (y > doc.page.height - 70) {
        doc.addPage();
        y = 48;
        drawHeader();
      }
      let x = left;
      doc.font(regular).fontSize(9).fillColor(CHOCOLATE);
      row.forEach((cell, index) => {
        const column = columns[index]!;
        doc.text(cell, x, y, { width: column.width - 6, align: column.align ?? "left", lineBreak: false, ellipsis: true });
        x += column.width;
      });
      y += 15;
    }
    y += 14;
  };

  const totalsCells = (t: ReportTotals) => [
    String(t.orders), formatCad(t.subtotalCents - t.discountCents), formatCad(t.shippingCents),
    formatCad(t.taxCents), formatCad(t.totalCents),
  ];
  const totalsColumns = [
    { label: "Orders", width: 50, align: "right" as const },
    { label: "Sales after discount", width: 100, align: "right" as const },
    { label: "Shipping", width: 75, align: "right" as const },
    { label: "Tax", width: 65, align: "right" as const },
    { label: "Total", width: 80, align: "right" as const },
  ];

  if (!report.period.month) {
    table(
      "By month",
      [{ label: "Month", width: width - 370 }, ...totalsColumns],
      report.byMonth.map((m) => [m.label, ...totalsCells(m.totals)]),
    );
  }
  table(
    "By customer location",
    [{ label: "Region", width: width - 370 }, ...totalsColumns],
    report.byRegion.map((r) => [r.region, ...totalsCells(r.totals)]),
  );
  table(
    "By product",
    [
      { label: "Product", width: width - 160 },
      { label: "Qty", width: 60, align: "right" },
      { label: "Amount", width: 100, align: "right" },
    ],
    report.byProduct.map((p) => [p.name, String(p.quantity), formatCad(p.amountCents)]),
  );
  table(
    "Orders",
    [
      { label: "Date", width: 70 },
      { label: "Order", width: 55 },
      { label: "Customer", width: width - 330 },
      { label: "Where", width: 55 },
      { label: "Status", width: 65 },
      { label: "Total", width: 85, align: "right" },
    ],
    report.orders.map((o) => [
      o.date, o.number, o.customerName || o.customerEmail,
      [o.country, o.province].filter(Boolean).join("-"), o.status === "REFUNDED" ? "Refunded" : "Paid",
      formatCad(o.totalCents),
    ]),
  );

  doc.font(regular).fontSize(8).fillColor(SOFT);
  doc.text(
    "Figures come from the shop's order records (Stripe Checkout). Stripe processing fees are not deducted here; download them from the Stripe Dashboard (Reports > Balance) as a business expense.",
    left, Math.min(y, doc.page.height - 80), { width },
  );

  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i += 1) {
    doc.switchToPage(i);
    doc.page.margins.bottom = 0;
    doc.font(regular).fontSize(8).fillColor(SOFT);
    doc.text(`${BUSINESS.tradeName} · ${report.label} · page ${i + 1} of ${range.count}`, left, doc.page.height - 36, {
      width, align: "center", lineBreak: false,
    });
  }
}
