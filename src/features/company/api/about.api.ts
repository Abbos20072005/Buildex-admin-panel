import { api } from "@/shared/api";

/** The one record of `/admin/about-us/`: the site's /about page (BLD-731). GET and PATCH only. */
export interface AboutUs {
  description_uz: string | null;
  description_ru: string | null;
  meta_title_uz: string | null;
  meta_title_ru: string | null;
  meta_description_uz: string | null;
  meta_description_ru: string | null;
  updated_at: string | null;
}

export type AboutUsPatch = Partial<Omit<AboutUs, "updated_at">>;

export const aboutApi = {
  get: () => api.get<AboutUs>("/about-us/"),
  update: (patch: AboutUsPatch) => api.patch<AboutUs>("/about-us/", patch),
};
