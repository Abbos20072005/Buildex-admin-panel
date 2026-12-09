import type { PublishStatus } from "../model/types";

/**
 * Where the admin status and what the site shows disagree (BLD-661): the site shows only the
 * products with `is_active`, whatever their publish status is.
 * `hidden`: published here, not on the site; `draftLive`: a draft here, but on the site.
 */
export type SiteMismatch = "hidden" | "draftLive";

export const siteMismatch = (product: {
  publishStatus: PublishStatus;
  isActive: boolean;
}): SiteMismatch | null => {
  if (product.publishStatus === "published" && !product.isActive) return "hidden";
  if (product.publishStatus === "draft" && product.isActive) return "draftLive";
  return null;
};
