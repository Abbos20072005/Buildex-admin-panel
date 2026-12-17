import { api } from "@/shared/api";

/** `/admin/app-versions/`: exactly two records, only GET and PATCH. */
export interface AppVersion {
  platform: "ios" | "android";
  /** "" = no update is offered */
  latest_version: string;
  /** "" = no forced update */
  min_version: string;
  message_uz: string;
  message_ru: string;
  /** read-only: comes from site-info */
  store_url: string | null;
  updated_at: string | null;
}

export type AppVersionPatch = Partial<
  Pick<AppVersion, "latest_version" | "min_version" | "message_uz" | "message_ru">
>;

export const appVersionsApi = {
  list: () => api.get<AppVersion[]>("/app-versions/"),
  update: (platform: AppVersion["platform"], patch: AppVersionPatch) =>
    api.patch<AppVersion>(`/app-versions/${platform}/`, patch),
};
