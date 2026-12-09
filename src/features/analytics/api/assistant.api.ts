import { api, type Query } from "@/shared/api";
import type { ImageSearchFilters } from "./imageSearch.api";

/** `site` = the site, `app` = Buildex Go, `unknown` = the channel was not sent */
export type AssistantChannel = "all" | "app" | "site" | "unknown";

export interface AssistantFilters {
  period: ImageSearchFilters["period"];
  channel: AssistantChannel;
}

/** One status or one error: how many questions and what share of all of them. */
export interface AssistantShare {
  key: string;
  count: number;
  /** 0–100 of all the questions of the row */
  percent: number;
}

/** A day, or the whole period (`date` is empty then). */
export interface AssistantRow {
  date: string;
  /** every question: answered and failed */
  requests: number;
  statuses: AssistantShare[];
  errors: AssistantShare[];
  /** answers that came with the "contact an operator" button */
  operator: AssistantShare;
  /** answered questions and AI failures; `null` when there were none */
  p50Ms: number | null;
  p95Ms: number | null;
  costUsd: number;
}

export interface AssistantQuestion {
  /** already without phones, cards, e-mails: the API replaces them with [TELEFON] and so on */
  text: string;
  count: number;
}

export interface AssistantStats {
  total: AssistantRow;
  days: AssistantRow[];
  topQuestions: AssistantQuestion[];
  topUnanswered: AssistantQuestion[];
}

/* ---------- raw shape of GET /admin/analytics/assistant/ ---------- */

interface ShareDto {
  key?: string;
  count?: number;
  percent?: number | string;
}

interface RowDto {
  date?: string | null;
  requests?: number;
  statuses?: ShareDto[];
  errors?: ShareDto[];
  operator?: ShareDto;
  p50_ms?: number | null;
  p95_ms?: number | null;
  /** a number or a decimal string */
  cost_usd?: number | string | null;
}

interface StatsDto {
  total: RowDto;
  days?: RowDto[];
  top_questions?: AssistantQuestion[];
  top_unanswered?: AssistantQuestion[];
}

const mapShare = (item: ShareDto = {}): AssistantShare => ({
  key: item.key ?? "",
  count: item.count ?? 0,
  percent: Number(item.percent) || 0,
});

const mapRow = (dto: RowDto): AssistantRow => ({
  date: dto.date ?? "",
  requests: dto.requests ?? 0,
  statuses: (dto.statuses ?? []).map(mapShare),
  errors: (dto.errors ?? []).map(mapShare),
  operator: mapShare(dto.operator),
  p50Ms: dto.p50_ms ?? null,
  p95Ms: dto.p95_ms ?? null,
  costUsd: Number(dto.cost_usd) || 0,
});

function toQuery({ period, channel }: AssistantFilters): Query {
  return {
    ...(period.kind === "days"
      ? { days: period.days }
      : { date_from: period.from, date_to: period.to }),
    channel: channel === "all" ? undefined : channel,
  };
}

export const assistantStatsApi = {
  /** GET /admin/analytics/assistant/ — the whole period and every day of it (empty days too) */
  async get(filters: AssistantFilters): Promise<AssistantStats> {
    const dto = await api.get<StatsDto>("/analytics/assistant/", toQuery(filters));
    return {
      total: mapRow(dto.total),
      days: (dto.days ?? []).map(mapRow),
      topQuestions: dto.top_questions ?? [],
      topUnanswered: dto.top_unanswered ?? [],
    };
  },
};
