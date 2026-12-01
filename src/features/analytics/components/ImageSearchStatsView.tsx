import { Table, type TableColumnsType } from "antd";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import { oneDecimal, percent } from "@/features/dashboard";
import { formatNumber } from "@/shared/lib/format";
import type { ImageSearchRow, ImageSearchShare, ImageSearchStats } from "../api/imageSearch.api";
import { ShareBars } from "./ShareBars";

/** "850 ms", "1,2 s"; `null` — nobody reached the AI that day */
const duration = (ms: number | null) =>
  ms === null ? "—" : ms < 1000 ? `${Math.round(ms)} ms` : `${oneDecimal(ms / 1000)} s`;

const usd = (value: number) => `$${value.toFixed(value < 1 ? 3 : 2)}`;

const shareOf = (shares: ImageSearchShare[], key: string) =>
  shares.find((share) => share.key === key)?.percent ?? 0;

const errorsPercent = (row: ImageSearchRow) =>
  row.errors.reduce((sum, share) => sum + share.percent, 0);

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="text-sm font-semibold text-slate-500">{label}</div>
      <div className="mt-2 text-2xl leading-none font-extrabold tracking-tight tabular-nums">
        {value}
      </div>
      {hint && <div className="mt-2 text-xs text-slate-500">{hint}</div>}
    </div>
  );
}

/** Tahlil → Rasm qidiruvi: the requests of the search by a photo, day by day (no photos, no people). */
export function ImageSearchStatsView({ data }: { data: ImageSearchStats }) {
  const { t } = useTranslation();
  const { total, days } = data;

  const label = (kind: "error" | "status", key: string) =>
    t(`imageSearchStats.${kind}.${key}`, { defaultValue: key });
  const rows = (kind: "error" | "status", shares: ImageSearchShare[]) =>
    shares.map((share) => ({
      key: share.key,
      label: label(kind, share.key),
      percent: share.percent,
      value: formatNumber(share.count),
    }));

  const statusColumns: TableColumnsType<ImageSearchRow> = total.statuses.map(({ key }) => ({
    key,
    title: label("status", key),
    align: "right",
    width: 110,
    render: (_, row) => percent(shareOf(row.statuses, key)),
  }));

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label={t("imageSearchStats.kpi.requests")} value={formatNumber(total.requests)} />
        <Stat
          label={t("imageSearchStats.kpi.ok")}
          value={percent(shareOf(total.statuses, "ok"))}
          hint={t("imageSearchStats.kpiHint.ok")}
        />
        <Stat label={t("imageSearchStats.kpi.p50")} value={duration(total.p50Ms)} />
        <Stat
          label={t("imageSearchStats.kpi.p95")}
          value={duration(total.p95Ms)}
          hint={t("imageSearchStats.kpiHint.latency")}
        />
        <Stat label={t("imageSearchStats.kpi.cost")} value={usd(total.costUsd)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ShareBars
          title={t("imageSearchStats.statusTitle")}
          rows={rows("status", total.statuses)}
          barClass="bg-green-600"
          empty={t("imageSearchStats.empty")}
        />
        <ShareBars
          title={t("imageSearchStats.errorTitle")}
          subtitle={t("imageSearchStats.shareOfAll")}
          rows={rows("error", total.errors)}
          barClass="bg-red-500"
          empty={t("imageSearchStats.empty")}
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="px-4 pt-4 text-base font-bold">{t("imageSearchStats.dailyTitle")}</div>
        <Table<ImageSearchRow>
          className="mt-2"
          size="middle"
          rowKey="date"
          dataSource={[...days].reverse()}
          pagination={false}
          scroll={{ x: "max-content" }}
          columns={[
            {
              key: "date",
              title: t("imageSearchStats.columns.date"),
              width: 120,
              render: (_, row) => dayjs(row.date).format("DD.MM.YYYY"),
            },
            {
              key: "requests",
              title: t("imageSearchStats.columns.requests"),
              align: "right",
              width: 100,
              render: (_, row) => formatNumber(row.requests),
            },
            ...statusColumns,
            {
              key: "errors",
              title: t("imageSearchStats.columns.errors"),
              align: "right",
              width: 110,
              render: (_, row) => percent(errorsPercent(row)),
            },
            {
              key: "p50",
              title: t("imageSearchStats.kpi.p50"),
              align: "right",
              width: 100,
              render: (_, row) => duration(row.p50Ms),
            },
            {
              key: "p95",
              title: t("imageSearchStats.kpi.p95"),
              align: "right",
              width: 100,
              render: (_, row) => duration(row.p95Ms),
            },
            {
              key: "cost",
              title: t("imageSearchStats.kpi.cost"),
              align: "right",
              width: 100,
              render: (_, row) => usd(row.costUsd),
            },
          ]}
        />
      </div>
    </div>
  );
}
