import { CHECKOUT_SHIPPING_COUNTRIES } from "@/lib/stripe/shipping";
import type { Dictionary } from "@/lib/i18n/get-dictionary";

const COUNTRY_NAMES: Record<(typeof CHECKOUT_SHIPPING_COUNTRIES)[number], string> = {
  CA: "Canada",
  US: "United States",
  AU: "Australia",
  FR: "France",
  DE: "Germany",
  TR: "Turkey",
};

/** How it works, shipping and FAQ, shared by the club page and each issue page. */
export function ClubDetails({ dict, openFirst = true }: { dict: Dictionary; openFirst?: boolean }) {
  return (
    <div className="border-t border-line">
      <details className="soft-details" open={openFirst}>
        <summary>{dict.mailClub.detailsTitle}</summary>
        <div className="soft-details-body body-copy space-y-2">
          <p>{dict.mailClub.oneEnvelope}</p>
          <p>{dict.mailClub.renewalClosed}</p>
        </div>
      </details>
      <details className="soft-details">
        <summary>{dict.mailClub.shippingTitle}</summary>
        <div className="soft-details-body body-copy">
          <p>{dict.mailClub.deliveryScope}</p>
          <p className="mt-1 text-chocolate">
            {CHECKOUT_SHIPPING_COUNTRIES.map((code) => COUNTRY_NAMES[code]).join(", ")}
          </p>
        </div>
      </details>
      <details className="soft-details">
        <summary>{dict.mailClub.faqTitle}</summary>
        <ul className="soft-details-body space-y-4">
          {dict.mailClub.faq.map((item) => (
            <li key={item.q}>
              <p className="font-serif text-lg text-chocolate">{item.q}</p>
              <p className="body-copy mt-1">{item.a}</p>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
