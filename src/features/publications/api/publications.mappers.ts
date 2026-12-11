import type { Query } from "@/shared/api";
import { readLocalized, writeLocalized } from "@/shared/lib/localized";
import type { NewsInput, NewsItem, PublicationFilters, Video, VideoInput } from "../model/types";
import type { NewsDto, VideoDto } from "./publications.dto";

export const mapNews = (dto: NewsDto): NewsItem => ({
  id: dto.id,
  name: dto.title,
  title: readLocalized(dto, "title"),
  description: readLocalized(dto, "description"),
  image: dto.image || null,
  createdAt: dto.created_at,
  slug: readLocalized(dto, "slug"),
  authorName: readLocalized(dto, "author_name"),
  authorPosition: readLocalized(dto, "author_position"),
});

export const mapVideo = (dto: VideoDto): Video => ({
  id: dto.id,
  name: dto.name,
  title: readLocalized(dto, "name"),
  url: dto.url,
  createdAt: dto.created_at,
});

export const filtersToQuery = (filters: PublicationFilters): Query => ({
  search: filters.search?.trim() || undefined,
  from_created: filters.from,
  to_created: filters.to,
});

/** the fields of the news that are only in Uzbek and Russian (BLD-693) */
const SEO_LANGS = ["uz", "ru"] as const;

/**
 * The slug and the author of an article. A blank slug is not sent (the backend makes it from the
 * title); a blank author is sent as null, so it can be cleared.
 */
const newsSeoFields = (input: NewsInput) => {
  const body: Record<string, string | null> = {};
  for (const code of SEO_LANGS) {
    const slug = input.slug[code].trim();
    if (slug) body[`slug_${code}`] = slug;
    body[`author_name_${code}`] = input.authorName[code].trim() || null;
    body[`author_position_${code}`] = input.authorPosition[code].trim() || null;
  }
  return body;
};

/**
 * News has a picture, so it goes as multipart. When it is created, empty optional languages
 * are left out; when it is edited, they are sent as "" to clear them.
 */
export function newsToFormData(input: NewsInput, editing: boolean): FormData {
  const form = new FormData();
  const body = {
    ...writeLocalized("title", input.title),
    ...writeLocalized("description", input.description),
    ...newsSeoFields(input),
  };
  for (const [key, value] of Object.entries(body)) {
    if (value !== null) form.append(key, value);
    else if (editing) form.append(key, "");
  }
  if (input.image) form.append("image", input.image);
  return form;
}

/** Without a new picture the edit is a plain JSON PATCH. */
export const newsToBody = (input: NewsInput, editing: boolean): FormData | object =>
  input.image || !editing
    ? newsToFormData(input, editing)
    : {
        ...writeLocalized("title", input.title),
        ...writeLocalized("description", input.description),
        ...newsSeoFields(input),
      };

export const videoToBody = (input: VideoInput) => ({
  ...writeLocalized("name", input.title),
  url: input.url.trim(),
});
