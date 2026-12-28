import { useTranslation } from "react-i18next";
import { useProfessionHistoryQuery } from "@/features/professions";
import { formatDate } from "@/shared/lib/format";
import type { Customer } from "../../model/types";
import { SectionCard } from "./SectionCard";

/** The answer to «Siz kimsiz?» and its history; the staff only reads it (BLD-793). */
export function ProfessionCard({ customer }: { customer: Customer }) {
  const { t } = useTranslation();
  const history = useProfessionHistoryQuery(customer.id);
  const source = (key: string | null) => (key ? t(`professions.sources.${key}`) : "");

  return (
    <SectionCard title={t("professions.one")} flush>
      <div className="px-5 py-3">
        <div className="text-sm font-semibold">
          {customer.profession?.name ?? t("professions.notChosen")}
        </div>
        <div className="text-xs text-slate-500">
          {[
            source(customer.professionSource),
            customer.professionSetAt && formatDate(customer.professionSetAt),
            customer.professionSkips > 0 &&
              t("professions.skips", { count: customer.professionSkips }),
          ]
            .filter(Boolean)
            .join(" · ")}
        </div>
        <div className="mt-1 text-xs text-slate-500">
          {t(customer.marketingConsent ? "professions.consentOn" : "professions.consentOff")}
        </div>
      </div>
      {history.data?.map((row) => (
        <div key={row.id} className="border-t border-slate-100 px-5 py-2 text-xs">
          <div>
            {row.old_profession?.name ?? "—"} → {row.new_profession?.name ?? "—"}
          </div>
          <div className="text-slate-500">
            {[formatDate(row.created_at), source(row.source)].filter(Boolean).join(" · ")}
          </div>
        </div>
      ))}
    </SectionCard>
  );
}
