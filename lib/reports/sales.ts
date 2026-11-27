import "server-only";

import { requirePrisma } from "@/lib/db";
import { displayOrderNumber } from "@/lib/orders/number";

/** Books are kept in Montréal time, so an order belongs to the local day it was paid. */
export const REPORT_TIME_ZONE = "America/Toronto";

export type ReportPeriod = { year: number; month: number | null };

/** Club packages were briefly listed at CA$2 to test checkout before launch. */
const TEST_PRICE_CENTS = 200;

/**
 * Orders that are not real sales: Stripe test mode, the pre-launch CA$2 test
 * price, and orders refunded in full (a refunded test buy nets to zero).
 */
/** Checkout tests paid with a real card before launch; listed by order number. */
const TEST_ORDER_NUMBERS = new Set(["6805V"]);

function isTestOrder(row: {
  publicNumber: string;
  stripeCheckoutSessionId: string;
  items: { catalogProductId: string; unitAmountCadCents: number }[];
}): boolean {
  if (TEST_ORDER_NUMBERS.has(row.publicNumber.toUpperCase())) return true;
  if (row.stripeCheckoutSessionId.startsWith("cs_test_")) return true;
  return row.items.some(
    (item) => item.catalogProductId.startsWith("snail-mail-") && item.unitAmountCadCents === TEST_PRICE_CENTS,
  );
}

export type ReportOrder = {
  id: string;
  number: string;
  date: string;
  status: "PAID" | "REFUNDED" | "FAILED";
  customerName: string;
  customerEmail: string;
  country: string;
  province: string;
  items: string;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  stripePaymentIntentId: string;
};

export type ReportTotals = {
  orders: number;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
};

export type SalesReport = {
  period: ReportPeriod;
  label: string;
  generatedAt: Date;
  /** Paid orders still kept (not refunded). */
  sales: ReportTotals;
  refunds: ReportTotals;
  byMonth: { month: number; label: string; totals: ReportTotals }[];
  byRegion: { region: string; totals: ReportTotals }[];
  byProduct: { name: string; quantity: number; amountCents: number }[];
  orders: ReportOrder[];
  /** Test and fully refunded orders left out of every figure. */
  excluded: number;
};

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function monthName(month: number): string {
  return MONTHS[month - 1] ?? String(month);
}

export function periodLabel(period: ReportPeriod): string {
  return period.month ? `${monthName(period.month)} ${period.year}` : `Year ${period.year}`;
}

export function parsePeriod(input: { year?: string | null; month?: string | null }): ReportPeriod {
  const now = localParts(new Date());
  const year = Number(input.year);
  const month = Number(input.month);
  return {
    year: Number.isInteger(year) && year >= 2024 && year <= now.year + 1 ? year : now.year,
    month: Number.isInteger(month) && month >= 1 && month <= 12 ? month : null,
  };
}

function localParts(date: Date): { year: number; month: number; day: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: REPORT_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: `${get("year")}-${get("month")}-${get("day")}`,
  };
}

function empty(): ReportTotals {
  return { orders: 0, subtotalCents: 0, discountCents: 0, shippingCents: 0, taxCents: 0, totalCents: 0 };
}

function add(target: ReportTotals, order: ReportOrder) {
  target.orders += 1;
  target.subtotalCents += order.subtotalCents;
  target.discountCents += order.discountCents;
  target.shippingCents += order.shippingCents;
  target.taxCents += order.taxCents;
  target.totalCents += order.totalCents;
}

/** Canada by province (where GST/HST/QST would be owed once registered), then USA, then other countries. */
function regionOf(order: ReportOrder): string {
  if (order.country === "CA") return order.province ? `Canada – ${order.province}` : "Canada";
  if (order.country === "US") return "United States";
  return order.country ? `International – ${order.country}` : "Unknown";
}

export async function loadSalesReport(period: ReportPeriod): Promise<SalesReport> {
  const db = requirePrisma();
  // A day of margin on both sides; the exact local-time filter runs below.
  const from = new Date(Date.UTC(period.year, (period.month ?? 1) - 1, 1) - 86_400_000);
  const to = period.month
    ? new Date(Date.UTC(period.year, period.month, 1) + 86_400_000)
    : new Date(Date.UTC(period.year + 1, 0, 1) + 86_400_000);

  const rows = await db.order.findMany({
    where: { createdAt: { gte: from, lt: to }, paymentStatus: { in: ["PAID", "REFUNDED"] } },
    include: { items: true },
    orderBy: { createdAt: "asc" },
  });

  const orders: ReportOrder[] = [];
  let excluded = 0;
  for (const row of rows) {
    const local = localParts(row.createdAt);
    if (local.year !== period.year) continue;
    if (period.month && local.month !== period.month) continue;
    if (isTestOrder(row) || row.paymentStatus !== "PAID") {
      excluded += 1;
      continue;
    }
    const subtotalCents = row.items.reduce(
      (sum, item) => sum + item.unitAmountCadCents * item.quantity,
      0,
    );
    orders.push({
      id: row.id,
      number: displayOrderNumber(row.publicNumber),
      date: local.day,
      status: row.paymentStatus,
      customerName: row.customerName ?? row.shippingName ?? "",
      customerEmail: row.customerEmail,
      country: (row.shippingCountry ?? "").toUpperCase(),
      province: (row.shippingState ?? "").toUpperCase(),
      items: row.items.map((item) => `${item.name} x${item.quantity}`).join("; "),
      subtotalCents,
      discountCents: row.discountAmountCadCents ?? 0,
      shippingCents: row.shippingAmountCadCents ?? 0,
      taxCents: row.taxAmountCadCents ?? 0,
      totalCents: row.amountTotalCadCents,
      stripePaymentIntentId: row.stripePaymentIntentId ?? "",
    });
  }

  const sales = empty();
  const refunds = empty();
  const months = new Map<number, ReportTotals>();
  const regions = new Map<string, ReportTotals>();
  const products = new Map<string, { quantity: number; amountCents: number }>();

  for (const order of orders) {
    if (order.status === "REFUNDED") {
      add(refunds, order);
      continue;
    }
    add(sales, order);
    const month = Number(order.date.slice(5, 7));
    if (!months.has(month)) months.set(month, empty());
    add(months.get(month)!, order);
    const region = regionOf(order);
    if (!regions.has(region)) regions.set(region, empty());
    add(regions.get(region)!, order);
  }
  for (const row of rows) {
    if (row.paymentStatus !== "PAID" || !orders.some((order) => order.id === row.id)) continue;
    for (const item of row.items) {
      const current = products.get(item.name) ?? { quantity: 0, amountCents: 0 };
      current.quantity += item.quantity;
      current.amountCents += item.unitAmountCadCents * item.quantity;
      products.set(item.name, current);
    }
  }

  const monthList = period.month ? [period.month] : Array.from({ length: 12 }, (_, i) => i + 1);
  return {
    period,
    label: periodLabel(period),
    generatedAt: new Date(),
    sales,
    refunds,
    byMonth: monthList.map((month) => ({
      month,
      label: monthName(month),
      totals: months.get(month) ?? empty(),
    })),
    byRegion: [...regions.entries()]
      .map(([region, totals]) => ({ region, totals }))
      .sort((a, b) => b.totals.totalCents - a.totals.totalCents),
    byProduct: [...products.entries()]
      .map(([name, value]) => ({ name, ...value }))
      .sort((a, b) => b.amountCents - a.amountCents),
    orders,
    excluded,
  };
}

export function formatCad(cents: number): string {
  return new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(cents / 100);
}

function csvCell(value: string | number): string {
  const text = String(value);
  // Keep spreadsheet apps from running a cell as a formula.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

const dollars = (cents: number) => (cents / 100).toFixed(2);

/** One row per order, amounts in CAD dollars, ready for Excel, Numbers or an accountant. */
export function salesReportCsv(report: SalesReport): string {
  const header = [
    "Date", "Order", "Status", "Customer", "Email", "Country", "Province/State", "Items",
    "Subtotal (CAD)", "Discount (CAD)", "Shipping (CAD)", "Tax collected (CAD)", "Total charged (CAD)",
    "Stripe payment",
  ];
  const lines = [header.map(csvCell).join(",")];
  for (const order of report.orders) {
    lines.push(
      [
        order.date, order.number, order.status, order.customerName, order.customerEmail,
        order.country, order.province, order.items,
        dollars(order.subtotalCents), dollars(order.discountCents), dollars(order.shippingCents),
        dollars(order.taxCents), dollars(order.totalCents), order.stripePaymentIntentId,
      ].map(csvCell).join(","),
    );
  }
  lines.push("");
  lines.push(["Total sales kept", "", "", "", "", "", "", `${report.sales.orders} orders`,
    dollars(report.sales.subtotalCents), dollars(report.sales.discountCents),
    dollars(report.sales.shippingCents), dollars(report.sales.taxCents),
    dollars(report.sales.totalCents)].map(csvCell).join(","));
  // BOM so Excel opens accented names correctly.
  return `﻿${lines.join("\r\n")}\r\n`;
}
