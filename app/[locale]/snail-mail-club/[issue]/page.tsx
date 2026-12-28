import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { hrefFor } from "@/lib/nav";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ProductGallery } from "@/components/product-gallery";
import { SnailMailPackagePicker } from "@/components/snail-mail-package-picker";
import { clubIssueCopy } from "@/lib/catalog/club-copy";
import { getClubIssue, issueMonthLabel, issueStartKey } from "@/lib/catalog/club-issues";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { paymentsCheckoutEnabled } from "@/lib/stripe/config";
import { loadShopProducts } from "@/lib/catalog/shop-db";
import { LOW_STOCK_THRESHOLD } from "@/lib/catalog/products";
import { clubIssueStockKey, getStockLeft } from "@/lib/catalog/stock";
import { ClubDetails } from "../club-shared";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; issue: string }>;
}): Promise<Metadata> {
  const { locale: raw, issue: slug } = await params;
  await loadShopProducts();
  const issue = getClubIssue(slug);
  if (!isLocale(raw) || !issue) return {};
  const dict = await getDictionary(raw);
  return { title: `${dict.mailClub.title} · ${issueMonthLabel(issue, raw)}` };
}

export default async function ClubIssuePage({
  params,
}: {
  params: Promise<{ locale: string; issue: string }>;
}) {
  const { locale: raw, issue: slug } = await params;
  await loadShopProducts();
  const issue = getClubIssue(slug);
  if (!isLocale(raw) || !issue || issue.hidden) notFound();
  const dict = await getDictionary(raw);
  const copy = clubIssueCopy(dict, issue);
  const month = issueMonthLabel(issue, raw);
  const left = await getStockLeft(clubIssueStockKey(issue.slug));
  const soldOut = left === 0;

  return (
    <main className="section-pad mx-auto w-full max-w-6xl flex-1 py-8 md:py-12">
      <Breadcrumbs
        locale={raw}
        label={dict.a11y.breadcrumb}
        items={[
          { label: dict.nav.home, path: "" },
          { label: dict.mailClub.title, path: "/snail-mail-club" },
          { label: month },
        ]}
      />
      <div className="mt-6 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-14">
        <div>
          <ProductGallery images={issue.images} alt={copy.alt} />
          <div className="mt-10 hidden lg:block">
            <ClubDetails dict={dict} />
          </div>
        </div>

        <aside>
          <p className="kicker">
            {dict.mailClub.issueLabel.replace("{n}", String(issue.number).padStart(2, "0"))} · {month}
          </p>
          <h1 className="page-title mt-2">{copy.title}</h1>
          <p className="body-copy mt-3 whitespace-pre-line">{copy.body}</p>
          <p className="mt-3 text-sm font-medium text-chocolate">
            {dict.mailClub.startsWith.replace("{month}", month)}
          </p>
          {left !== undefined && left <= LOW_STOCK_THRESHOLD ? (
            <p className="mt-3 inline-block rounded-full bg-pink/25 px-3 py-1 text-sm font-medium text-pink-deep">
              {soldOut ? dict.stickerSheets.soldOut : dict.stickerSheets.onlyLeft.replace("{n}", String(left))}
            </p>
          ) : null}
          {soldOut ? (
            <div className="store-card mt-6 px-5 py-6 sm:px-7 sm:py-7">
              <p className="font-serif text-2xl text-chocolate">{dict.stickerSheets.soldOut}</p>
              <p className="body-copy mt-2">{dict.mailClub.soldOutNote}</p>
              <Link href={hrefFor(raw, "/snail-mail-club")} className="btn-secondary btn-inline mt-4">
                {dict.mailClub.soldOutCta}
              </Link>
            </div>
          ) : (
          <div className="store-card mt-6 px-5 py-6 sm:px-7 sm:py-7 lg:sticky lg:top-28">
            <SnailMailPackagePicker
              locale={raw}
              enabled={paymentsCheckoutEnabled()}
              startKey={issueStartKey(issue)}
              labels={{
                listedPriceLabel: dict.mailClub.listedPriceLabel,
                termLabel: dict.mailClub.termLabel,
                regionLabel: dict.mailClub.regionLabel,
                term1: dict.mailClub.term1,
                term3: dict.mailClub.term3,
                term6: dict.mailClub.term6,
                term12: dict.mailClub.term12,
                regionCanada: dict.mailClub.regionCanada,
                regionUsa: dict.mailClub.regionUsa,
                regionInternational: dict.mailClub.regionInternational,
                oneEnvelope: dict.mailClub.oneEnvelope,
                paidOnce: dict.mailClub.paidOnce,
                postageIncluded: dict.mailClub.shippingNotIncluded,
                internationalNote: dict.mailClub.internationalNote,
                detailsTitle: dict.mailClub.detailsTitle,
                checkout: dict.mailClub.joinCta,
                addPackage: dict.mailClub.addPackage,
                added: dict.cart.addedToast,
                unavailable: dict.mailClub.joinDisabled,
                error: dict.checkout.error,
              }}
            />
          </div>
          )}
          <div className="mt-10 lg:hidden">
            <ClubDetails dict={dict} />
          </div>
        </aside>
      </div>
    </main>
  );
}
