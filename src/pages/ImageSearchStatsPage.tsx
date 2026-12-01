import { Alert, Button, DatePicker, Segmented, Select, Skeleton } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ImageSearchStatsView,
  useImageSearchStatsQuery,
  type ImageSearchChannel,
  type ImageSearchFilters,
} from "@/features/analytics";
import { getErrorMessage } from "@/shared/api";

type PeriodKey = "today" | "7" | "30" | "range";

const DATE = "DD.MM.YYYY";

const DAYS: Record<Exclude<PeriodKey, "range">, number> = { today: 1, "7": 7, "30": 30 };

/** Tahlil → Rasm qidiruvi: requests, statuses, errors, p50 / p95 time and cost, day by day. */
export function ImageSearchStatsPage() {
  const { t } = useTranslation();
  const [periodKey, setPeriodKey] = useState<PeriodKey>("30");
  const [range, setRange] = useState<[string, string] | null>(null);
  const [channel, setChannel] = useState<ImageSearchChannel>("all");

  // a custom range without both dates yet falls back to the last 30 days
  const period: ImageSearchFilters["period"] =
    periodKey === "range" && range
      ? { kind: "range", from: range[0], to: range[1] }
      : { kind: "days", days: DAYS[periodKey === "range" ? "30" : periodKey] };

  const query = useImageSearchStatsQuery({ period, channel });
  const data = query.data;

  return (
    <>
      <div className="mb-4">
        <div className="text-xs text-slate-500">{t("nav.analytics")}</div>
        <h1 className="m-0 text-2xl font-bold tracking-tight">{t("nav.imageSearchStats")}</h1>
        <div className="mt-1 text-xs text-slate-500">{t("imageSearchStats.subtitle")}</div>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented<PeriodKey>
          value={periodKey}
          onChange={setPeriodKey}
          options={[
            { value: "today", label: t("analytics.periods.today") },
            { value: "7", label: t("analytics.periods.7") },
            { value: "30", label: t("analytics.periods.30") },
            { value: "range", label: t("analytics.periods.range") },
          ]}
        />
        {periodKey === "range" && (
          <DatePicker.RangePicker
            format={DATE}
            allowClear={false}
            disabledDate={(date, info) => {
              // at most 366 days between the two ends (the same limit as the other reports)
              const start = info.from;
              return !!start && Math.abs(date.diff(start, "day")) > 365;
            }}
            defaultValue={range ? [dayjs(range[0]), dayjs(range[1])] : undefined}
            onChange={(dates) =>
              dates?.[0] &&
              dates[1] &&
              setRange([dates[0].format("YYYY-MM-DD"), dates[1].format("YYYY-MM-DD")])
            }
          />
        )}
        <Select<ImageSearchChannel>
          className="w-48"
          value={channel}
          onChange={setChannel}
          options={(["all", "web", "app", "telegram"] as const).map((value) => ({
            value,
            label: t("analytics.channelFilter", { value: t(`imageSearchStats.channels.${value}`) }),
          }))}
        />
      </div>

      {query.error && !data ? (
        <Alert
          type="error"
          showIcon
          title={t("analytics.loadError")}
          description={getErrorMessage(query.error)}
          action={
            <Button size="small" onClick={() => void query.refetch()}>
              {t("common.retry")}
            </Button>
          }
        />
      ) : data ? (
        <ImageSearchStatsView data={data} />
      ) : (
        <Skeleton active paragraph={{ rows: 10 }} />
      )}
    </>
  );
}
