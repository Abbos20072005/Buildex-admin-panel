import { Card, Table, type TableColumnsType } from "antd";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import { percent } from "@/features/dashboard";
import { formatNumber } from "@/shared/lib/format";
import type {
  AssistantQuestion,
  AssistantRow,
  AssistantShare,
  AssistantStats,
} from "../api/assistant.api";
import { duration } from "../lib/duration";
import { ShareBars } from "./ShareBars";
import { Stat } from "./Stat";
import { StackedBarChart } from "./StackedBarChart";

const usd = (value: number) => `$${value.toFixed(value < 1 ? 4 : 2)}`;

const shareOf = (shares: AssistantShare[], key: string) =>
  shares.find((share) => share.key === key)?.percent ?? 0;

const countOf = (shares: AssistantShare[], key: string) =>
  shares.find((share) => share.key === key)?.count ?? 0;

const errorsCount = (row: AssistantRow) => row.errors.reduce((sum, share) => sum + share.count, 0);

const errorsPercent = (row: AssistantRow) =>
  row.requests ? (errorsCount(row) / row.requests) * 100 : 0;

/** Tahlil → AI yordamchi: the questions of the chat day by day (the API hides the personal data). */
export function AssistantStatsView({ data }: { data: AssistantStats }) {
  const { t } = useTranslation();
  const { total, days } = data;

  const label = (kind: "error" | "status", key: string) =>
    t(`assistantStats.${kind}.${key}`, { defaultValue: key });
  const rows = (kind: "error" | "status", shares: AssistantShare[]) =>
    shares.map((share) => ({
      key: share.key,
      label: label(kind, share.key),
      percent: share.percent,
      value: formatNumber(share.count),
    }));

  const statusColumns: TableColumnsType<AssistantRow> = total.statuses.map(({ key }) => ({
    key,
    title: label("status", key),
    align: "right",
    width: 120,
    render: (_, row) => percent(shareOf(row.statuses, key)),
  }));

  const questionColumns: TableColumnsType<AssistantQuestion> = [
    { key: "text", title: t("assistantStats.columns.question"), dataIndex: "text" },
    {
      key: "count",
      title: t("assistantStats.columns.count"),
      dataIndex: "count",
      align: "right",
      width: 100,
      render: (value: number) => formatNumber(value),
    },
  ];

  const segments = [
    {
      key: "products",
      label: label("status", "products"),
      fillClass: "fill-green-600",
      values: days.map((row) => countOf(row.statuses, "products")),
    },
    {
      key: "no_products",
      label: label("status", "no_products"),
      fillClass: "fill-amber-500",
      values: days.map((row) => countOf(row.statuses, "no_products")),
    },
    {
      key: "other",
      label: label("status", "other"),
      fillClass: "fill-slate-400",
      values: days.map((row) => countOf(row.statuses, "other")),
    },
    {
      key: "errors",
      label: t("assistantStats.columns.errors"),
      fillClass: "fill-red-500",
      values: days.map(errorsCount),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label={t("assistantStats.kpi.requests")} value={formatNumber(total.requests)} />
        <Stat
          label={t("assistantStats.kpi.products")}
          value={percent(shareOf(total.statuses, "products"))}
          hint={t("assistantStats.kpiHint.products")}
        />
        <Stat
          label={t("assistantStats.kpi.no_products")}
          value={percent(shareOf(total.statuses, "no_products"))}
          hint={t("assistantStats.kpiHint.no_products")}
        />
        <Stat
          label={t("assistantStats.kpi.other")}
          value={percent(shareOf(total.statuses, "other"))}
          hint={t("assistantStats.kpiHint.other")}
        />
        <Stat
          label={t("assistantStats.kpi.errors")}
          value={percent(errorsPercent(total))}
          hint={t("assistantStats.kpiHint.errors")}
        />
        <Stat
          label={t("assistantStats.kpi.operator")}
          value={percent(total.operator.percent)}
          hint={t("assistantStats.kpiHint.operator", { count: total.operator.count })}
        />
        <Stat label={t("assistantStats.kpi.p50")} value={duration(total.p50Ms)} />
        <Stat
          label={t("assistantStats.kpi.p95")}
          value={duration(total.p95Ms)}
          hint={t("assistantStats.kpiHint.latency")}
        />
        <Stat label={t("assistantStats.kpi.cost")} value={usd(total.costUsd)} />
      </div>

      <Card title={<span className="text-base font-bold">{t("assistantStats.chartTitle")}</span>}>
        <StackedBarChart
          dates={days.map((row) => row.date)}
          segments={segments}
          totalLabel={t("assistantStats.kpi.requests")}
        />
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <ShareBars
          title={t("assistantStats.statusTitle")}
          rows={rows("status", total.statuses)}
          barClass="bg-green-600"
          empty={t("assistantStats.empty")}
        />
        <ShareBars
          title={t("assistantStats.errorTitle")}
          subtitle={t("assistantStats.shareOfAll")}
          rows={rows("error", total.errors)}
          barClass="bg-red-500"
          empty={t("assistantStats.empty")}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {(
          [
            ["topQuestions", data.topQuestions],
            ["topUnanswered", data.topUnanswered],
          ] as const
        ).map(([key, list]) => (
          <div key={key} className="rounded-xl border border-slate-200 bg-white">
            <div className="px-4 pt-4">
              <div className="text-base font-bold">{t(`assistantStats.${key}`)}</div>
              <div className="mt-1 text-xs text-slate-500">{t(`assistantStats.${key}Hint`)}</div>
            </div>
            <Table<AssistantQuestion>
              className="mt-2"
              size="middle"
              rowKey="text"
              dataSource={list}
              pagination={false}
              columns={questionColumns}
              locale={{ emptyText: t("assistantStats.empty") }}
            />
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="px-4 pt-4 text-base font-bold">{t("assistantStats.dailyTitle")}</div>
        <Table<AssistantRow>
          className="mt-2"
          size="middle"
          rowKey="date"
          dataSource={[...days].reverse()}
          pagination={false}
          scroll={{ x: "max-content" }}
          columns={[
            {
              key: "date",
              title: t("assistantStats.columns.date"),
              width: 120,
              render: (_, row) => dayjs(row.date).format("DD.MM.YYYY"),
            },
            {
              key: "requests",
              title: t("assistantStats.columns.requests"),
              align: "right",
              width: 100,
              render: (_, row) => formatNumber(row.requests),
            },
            ...statusColumns,
            {
              key: "errors",
              title: t("assistantStats.columns.errors"),
              align: "right",
              width: 110,
              render: (_, row) => percent(errorsPercent(row)),
            },
            {
              key: "operator",
              title: t("assistantStats.kpi.operator"),
              align: "right",
              width: 110,
              render: (_, row) => percent(row.operator.percent),
            },
            {
              key: "p50",
              title: t("assistantStats.kpi.p50"),
              align: "right",
              width: 100,
              render: (_, row) => duration(row.p50Ms),
            },
            {
              key: "p95",
              title: t("assistantStats.kpi.p95"),
              align: "right",
              width: 100,
              render: (_, row) => duration(row.p95Ms),
            },
            {
              key: "cost",
              title: t("assistantStats.kpi.cost"),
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
