import { api } from "@/shared/api";

/** The one record of `/admin/site-info/`: the company contacts and the checkout settings (BLD-699). */
export interface SiteInfo {
  legal_name_uz: string | null;
  legal_name_ru: string | null;
  inn: string | null;
  address_uz: string | null;
  address_ru: string | null;
  working_hours_uz: string | null;
  working_hours_ru: string | null;
  phone_number: string | null;
  additional_phone_number: string | null;
  email: string | null;
  telegram: string | null;
  instagram: string | null;
  facebook: string | null;
  youtube: string | null;
  telegram_support: string | null;
  google_play_url: string | null;
  app_store_url: string | null;
  /** so'm; `null` = no free delivery */
  free_delivery_from: string | null;
  pickup_enabled: boolean;
  updated_at: string | null;
}

export const companyApi = {
  get: () => api.get<SiteInfo>("/site-info/"),
  /** only the sent fields change; there is no PUT, POST or DELETE */
  update: (patch: Partial<SiteInfo>) => api.patch<SiteInfo>("/site-info/", patch),
};
