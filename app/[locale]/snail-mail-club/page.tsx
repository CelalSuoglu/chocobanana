import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { clubIssueCopy } from "@/lib/catalog/club-copy";
import { issueMonthLabel, listClubIssues } from "@/lib/catalog/club-issues";
import { loadShopProducts } from "@/lib/catalog/shop-db";
import { firstPhoto } from "@/lib/media";
import { LOW_STOCK_THRESHOLD } from "@/lib/catalog/products";
import { clubIssueStockKey, getStockLevels } from "@/lib/catalog/stock";
import { snailMailPriceCadCents } from "@/lib/catalog/snail-mail";
import { baseCurrency, formatCatalogPrice } from "@/lib/currency/config";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { hrefFor } from "@/lib/nav";
import { ClubDetails } from "./club-shared";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  if (!isLocale(raw)) return {};
  const dict = await getDictionary(raw);
  return { title: dict.mailClub.title };
}

export default async function MailClubPage({
  params,
}: PageProps<"/[locale]/snail-mail-club">) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  await loadShopProducts();
  const issues = listClubIssues();
  const stock = await getStockLevels();
  const dict = await getDictionary(raw);
  const from = formatCatalogPrice({
    amountCadCents: snailMailPriceCadCents("canada", 1),
    locale: raw,
    preferredCurrency: baseCurrency,
  }).primary;

  return (
    <main className="section-pad mx-auto w-full max-w-6xl flex-1 py-8 md:py-12">
      <Breadcrumbs
        locale={raw}
        label={dict.a11y.breadcrumb}
        items={[
          { label: dict.nav.home, path: "" },
          { label: dict.mailClub.title },
        ]}
      />
      <header className="mt-6 max-w-2xl">
        <p className="kicker">{dict.mailClub.eyebrow}</p>
        <h1 className="page-title mt-2">{dict.mailClub.title}</h1>
        <p className="page-lead">{dict.mailClub.productLead}</p>
      </header>

      <section className="mt-10">
        <h2 className="font-serif text-2xl text-chocolate md:text-3xl">{dict.mailClub.issuesTitle}</h2>
        <p className="body-copy mt-2 max-w-2xl">{dict.mailClub.issuesLead}</p>
        <ul className="mt-6 grid gap-6 sm:grid-cols-2">
          {issues.map((issue, index) => {
            const copy = clubIssueCopy(dict, issue);
            const href = hrefFor(raw, `/snail-mail-club/${issue.slug}`);
            const left = stock.get(clubIssueStockKey(issue.slug));
            const soldOut = left === 0;
            return (
              <li key={issue.slug} className="store-card overflow-hidden">
                <Link href={href} className="group block">
                  <div className="relative aspect-[4/5] overflow-hidden bg-cream">
                    <Image
                      src={firstPhoto(issue.images)}
                      alt={copy.alt}
                      fill
                      priority={index === 0}
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      sizes="(min-width: 640px) 50vw, 100vw"
                    />
                    {left !== undefined && left <= LOW_STOCK_THRESHOLD ? (
                      <span className="absolute left-3 top-3 rounded-full bg-paper/95 px-3 py-1 text-sm font-medium text-pink-deep shadow">
                        {soldOut
                          ? dict.stickerSheets.soldOut
                          : dict.stickerSheets.onlyLeft.replace("{n}", String(left))}
                      </span>
                    ) : null}
                  </div>
                  <div className="px-5 py-5">
                    <p className="kicker">
                      {dict.mailClub.issueLabel.replace("{n}", String(issue.number).padStart(2, "0"))} ·{" "}
                      {issueMonthLabel(issue, raw)}
                    </p>
                    <h3 className="mt-1 font-serif text-2xl text-chocolate">{copy.title}</h3>
                    <p className="mt-1 text-sm text-chocolate-soft">
                      {dict.mailClub.fromPrice.replace("{price}", from)}
                    </p>
                    <span className={`${soldOut ? "btn-secondary" : "btn-primary"} btn-inline mt-4`}>
                      {soldOut ? dict.stickerSheets.soldOut : dict.mailClub.issueCta}
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="mt-12 max-w-3xl">
        <ClubDetails dict={dict} openFirst={false} />
      </div>
    </main>
  );
}
