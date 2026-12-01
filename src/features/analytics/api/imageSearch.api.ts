import { api, type Query } from "@/shared/api";

export type ImageSearchChannel = "all" | "app" | "telegram" | "web";

export interface ImageSearchFilters {
  /** last N days (1 = today), or an exact range (both days included) */
  period: { kind: "days"; days: number } | { kind: "range"; from: string; to: string };
  channel: ImageSearchChannel;
}

/** One status or one error name: how many requests and what share of all of them. */
export interface ImageSearchShare {
  key: string;
  count: number;
  /** 0–100 of all the requests of the row */
  percent: number;
}

/** A day, or the whole period (`date` is empty then). */
export interface ImageSearchRow {
  date: string;
  /** every request, errors included */
  requests: number;
  statuses: ImageSearchShare[];
  errors: ImageSearchShare[];
  /** only the requests that reached the AI; `null` when there were none */
  p50Ms: number | null;
  p95Ms: number | null;
  costUsd: number;
}

export interface ImageSearchStats {
  total: ImageSearchRow;
  days: ImageSearchRow[];
}

/* ---------- raw shape of GET /admin/analytics/image-search/ ---------- */

interface ShareDto {
  key: string;
  count: number;
  percent: number;
}

interface RowDto {
  date?: string;
  requests: number;
  statuses?: ShareDto[];
  errors?: ShareDto[];
  p50_ms?: number | null;
  p95_ms?: number | null;
  /** a number or a decimal string */
  cost_usd?: number | string | null;
}

interface StatsDto {
  total: RowDto;
  days: RowDto[];
}

const mapShares = (items?: ShareDto[]): ImageSearchShare[] =>
  (items ?? []).map((item) => ({
    key: item.key,
    count: item.count,
    percent: Number(item.percent) || 0,
  }));

const mapRow = (dto: RowDto): ImageSearchRow => ({
  date: dto.date ?? "",
  requests: dto.requests ?? 0,
  statuses: mapShares(dto.statuses),
  errors: mapShares(dto.errors),
  p50Ms: dto.p50_ms ?? null,
  p95Ms: dto.p95_ms ?? null,
  costUsd: Number(dto.cost_usd) || 0,
});

function toQuery({ period, channel }: ImageSearchFilters): Query {
  return {
    ...(period.kind === "days"
      ? { days: period.days }
      : { date_from: period.from, date_to: period.to }),
    channel: channel === "all" ? undefined : channel,
  };
}

export const imageSearchStatsApi = {
  /** GET /admin/analytics/image-search/ — the whole period and every day of it (empty days too) */
  async get(filters: ImageSearchFilters): Promise<ImageSearchStats> {
    const dto = await api.get<StatsDto>("/analytics/image-search/", toQuery(filters));
    return { total: mapRow(dto.total), days: (dto.days ?? []).map(mapRow) };
  },
};
