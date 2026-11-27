import { requireOwner } from "@/lib/auth/session";
import { requirePrisma } from "@/lib/db";
import { buildInvoicePdf } from "@/lib/invoices/pdf";
import { displayOrderNumber } from "@/lib/orders/number";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Owner-only copy of a paid order's invoice, the same PDF the customer was emailed. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  await requireOwner();
  const { id } = await params;
  const order = await requirePrisma().order.findUnique({
    where: { id },
    include: { items: true },
  });
  if (!order || order.items.length === 0) {
    return new Response("Order not found", { status: 404 });
  }
  const orderNumber = displayOrderNumber(order.publicNumber);
  const pdf = await buildInvoicePdf({
    orderNumber,
    createdAt: order.createdAt,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone,
    shippingName: order.shippingName,
    shippingLine1: order.shippingLine1,
    shippingLine2: order.shippingLine2,
    shippingCity: order.shippingCity,
    shippingState: order.shippingState,
    shippingPostalCode: order.shippingPostalCode,
    shippingCountry: order.shippingCountry,
    items: order.items.map((item) => ({
      name: item.name,
      quantity: item.quantity,
      unitAmountCadCents: item.unitAmountCadCents,
    })),
    shippingAmountCadCents: order.shippingAmountCadCents,
    taxAmountCadCents: order.taxAmountCadCents,
    discountAmountCadCents: order.discountAmountCadCents,
    amountTotalCadCents: order.amountTotalCadCents,
    locale: order.locale,
  });
  const inline = new URL(request.url).searchParams.get("download") !== "1";
  return new Response(new Blob([pdf as BlobPart], { type: "application/pdf" }), {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="Chocobanana-invoice-${order.publicNumber}.pdf"`,
    },
  });
}
