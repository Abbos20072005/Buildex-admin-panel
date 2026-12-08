import type { Query } from "@/shared/api";
import {
  LINK_KINDS,
  type AttributeValue,
  type CategoryPath,
  type IkpuChange,
  type LinkedProduct,
  type LinkKind,
  type NamedRef,
  type Product,
  type ProductAttribute,
  type ProductCreate,
  type ProductDetail,
  type ProductFilters,
  type ProductLinks,
  type ProductPatch,
  type ProductStats,
} from "../model/types";
import type {
  AttributeValueDto,
  AttributeValueWriteDto,
  IkpuChangeDto,
  ItemCategoryRefDto,
  LinkedProductDto,
  NamedRefDto,
  ProductAttributeDto,
  ProductDto,
  ProductListDto,
  ProductStatsDto,
} from "./products.dto";

const LANGS = ["uz", "ru"] as const;

const ref = (dto: NamedRefDto | null | undefined): NamedRef | null =>
  dto ? { id: dto.id, name: dto.name ?? "" } : null;

const text = (value: string | null | undefined) => value ?? "";

/** "Category / Sub category / Item category" */
export function categoryPath(dto: ItemCategoryRefDto | null | undefined): CategoryPath | null {
  if (!dto) return null;
  const sub = dto.product_sub_category;
  const parts = [sub?.product_category?.name, sub?.name, dto.name].filter(Boolean);
  return { id: dto.id, name: dto.name ?? "", path: parts.join(" / ") };
}

export function mapProduct(dto: ProductListDto): Product {
  return {
    id: dto.id,
    name: dto.name ?? "",
    code: dto.product_code ?? null,
    articul: dto.articul_code ?? null,
    barcode: dto.barcode ?? null,
    image: dto.images?.[0]?.image ?? null,
    imagesCount: dto.images?.length ?? 0,
    brand: ref(dto.brand),
    badge: ref(dto.badge),
    category: ref(dto.product_item_category),
    price: Number(dto.price ?? 0),
    discountPrice: dto.discount_price != null ? Number(dto.discount_price) : null,
    discount: dto.discount ?? null,
    unit: dto.unit ?? "pcs",
    quantity: dto.quantity ?? 0,
    rating: Number(dto.rating ?? 0),
    commentsCount: dto.comments_quantity ?? 0,
    isActive: dto.is_active ?? true,
    erpActive: dto.erp_active ?? false,
    publishStatus: dto.publish_status ?? "draft",
    purchasable: dto.purchasable ?? false,
    createdAt: dto.created_at,
    updatedAt: dto.updated_at,
  };
}

export function mapAttribute(dto: ProductAttributeDto): ProductAttribute {
  return {
    id: dto.id,
    name: dto.name,
    valueType: dto.value_type,
    unit: text(dto.unit),
    options: (dto.options ?? []).map((option) => ({
      id: option.id,
      uz: option.value_uz,
      ru: option.value_ru,
    })),
    isFilterable: dto.is_filterable ?? false,
  };
}

function mapAttributeValue(dto: AttributeValueDto): AttributeValue {
  return {
    attribute: {
      id: dto.attribute.id,
      name: dto.attribute.name,
      valueType: dto.attribute.value_type,
      unit: text(dto.attribute.unit),
    },
    uz: dto.value_uz,
    ru: dto.value_ru,
  };
}

function mapLinked(dto: LinkedProductDto): LinkedProduct {
  return {
    id: dto.id,
    name: dto.name ?? "",
    image: dto.image ?? null,
    code: dto.product_code ?? null,
    articul: dto.articul_code ?? null,
    price: Number(dto.price ?? 0),
    discountPrice: dto.discount_price != null ? Number(dto.discount_price) : null,
    quantity: dto.quantity ?? 0,
    isActive: dto.is_active ?? true,
  };
}

/** Product → the shape of a link (the list rows have all of it). */
export function toLinkedProduct(product: Product): LinkedProduct {
  return {
    id: product.id,
    name: product.name,
    image: product.image,
    code: product.code,
    articul: product.articul,
    price: product.price,
    discountPrice: product.discountPrice,
    quantity: product.quantity,
    isActive: product.isActive,
  };
}

const LINK_FIELDS: Record<LinkKind, string> = {
  related: "related_products",
  alternative: "alternative_products",
  crossSell: "cross_sell_products",
};

function mapLinks(dto: ProductDto): ProductLinks {
  return {
    related: (dto.related_products ?? []).map(mapLinked),
    alternative: (dto.alternative_products ?? []).map(mapLinked),
    crossSell: (dto.cross_sell_products ?? []).map(mapLinked),
  };
}

export function mapProductDetail(dto: ProductDto): ProductDetail {
  const base = mapProduct(dto);
  return {
    ...base,
    names: { uz: text(dto.name_uz), ru: text(dto.name_ru) },
    descriptions: { uz: text(dto.description_uz), ru: text(dto.description_ru) },
    shortDescriptions: { uz: text(dto.short_description_uz), ru: text(dto.short_description_ru) },
    metaTitle: { uz: text(dto.meta_title_uz), ru: text(dto.meta_title_ru) },
    metaDescription: { uz: text(dto.meta_description_uz), ru: text(dto.meta_description_ru) },
    links: mapLinks(dto),
    category: categoryPath(dto.product_item_category),
    images: (dto.images ?? []).map((image) => ({ id: image.id, url: image.image })),
    attributeValues: (dto.attribute_values ?? []).map(mapAttributeValue),
    weight: dto.weight ?? null,
    length: dto.length ?? null,
    width: dto.width ?? null,
    height: dto.height ?? null,
    commentsCount: dto.comments_quantity ?? 0,
    questionsCount: dto.questions_quantity ?? 0,
    ikpuCode: text(dto.ikpu_code),
    packageCode: text(dto.package_code),
  };
}

export function mapIkpuChange(dto: IkpuChangeDto): IkpuChange {
  return {
    id: dto.id,
    productName: dto.product?.name ?? "",
    field: dto.field === "package_code" ? "package_code" : "ikpu_code",
    changedBy: dto.changed_by?.full_name?.trim() || dto.changed_by?.username || "—",
    createdAt: dto.created_at,
    oldValue: text(dto.old_value),
    newValue: text(dto.new_value),
    source: dto.source === "order" || dto.order ? "order" : "product",
    orderId: dto.order?.id ?? null,
  };
}

export function mapProductStats(dto: ProductStatsDto): ProductStats {
  return {
    total: dto.total ?? 0,
    active: dto.active ?? 0,
    inactive: dto.inactive ?? 0,
    outOfStock: dto.out_of_stock ?? 0,
    discounted: dto.discounted ?? 0,
  };
}

export function filtersToQuery(filters: ProductFilters): Query {
  return {
    search: filters.search,
    category: filters.category,
    brand: filters.brand,
    badge: filters.badge,
    unit: filters.unit,
    publish_status: filters.publishStatus,
    is_active: filters.isActive,
    in_stock: filters.inStock,
    has_discount: filters.hasDiscount,
    purchasable: filters.purchasable,
    erp_active: filters.erpActive,
    ikpu_missing: filters.ikpuMissing,
    min_price: filters.minPrice,
    max_price: filters.maxPrice,
    from_created: filters.from,
    to_created: filters.to,
  };
}

/**
 * Both texts are required by the API. Numbers and "true"/"false" must be the same in both
 * languages, so a value filled in one language only is copied to the other.
 */
function attributeValueToDto(item: AttributeValue): AttributeValueWriteDto {
  return {
    attribute: item.attribute.id,
    value_uz: item.uz || item.ru,
    value_ru: item.ru || item.uz,
  };
}

/** An empty field is left out of the request: the API fills its default (null / 0). */
const filled = (value: string) => value.trim() || undefined;

/** POST /admin/products/ — only `name_ru` and `description_ru` are required. */
export function createToDto(input: ProductCreate): Record<string, unknown> {
  const dto: Record<string, unknown> = { publish_status: "draft" };
  for (const lang of LANGS) {
    const name = filled(input.names[lang] ?? "");
    const description = filled(input.descriptions[lang] ?? "");
    const short = filled(input.shortDescriptions[lang] ?? "");
    if (name) dto[`name_${lang}`] = name;
    if (description) dto[`description_${lang}`] = description;
    if (short) dto[`short_description_${lang}`] = short;
    const metaTitle = filled(input.metaTitle[lang] ?? "");
    const metaDescription = filled(input.metaDescription[lang] ?? "");
    if (metaTitle) dto[`meta_title_${lang}`] = metaTitle;
    if (metaDescription) dto[`meta_description_${lang}`] = metaDescription;
  }
  if (input.brandId) dto.brand = input.brandId;
  if (input.modelId) dto.product_model = input.modelId;
  if (input.categoryId) dto.product_item_category = input.categoryId;
  if (input.badgeId) dto.badges = [input.badgeId];
  dto.price = input.price ?? 0;
  if (input.discountPrice !== null) dto.discount_price = input.discountPrice;
  if (input.discount !== null) dto.discount = input.discount;
  dto.unit = input.unit;
  dto.quantity = input.quantity ?? 0;
  const fields = {
    articul_code: input.articul,
    barcode: input.barcode,
    weight: input.weight,
    length: input.length,
    width: input.width,
    height: input.height,
  };
  for (const [key, value] of Object.entries(fields)) {
    if (filled(value)) dto[key] = value.trim();
  }
  const attributeValues = input.attributeValues.filter((item) => item.uz.trim() || item.ru.trim());
  if (attributeValues.length) dto.attribute_values = attributeValues.map(attributeValueToDto);
  for (const kind of LINK_KINDS) {
    const ids = input.links[kind];
    if (ids?.length) dto[LINK_FIELDS[kind]] = ids;
  }
  dto.purchasable = input.purchasable;
  dto.on_order = input.onOrder;
  return dto;
}

export function patchToDto(patch: ProductPatch): Partial<Record<string, unknown>> {
  const dto: Record<string, unknown> = {};
  for (const lang of LANGS) {
    if (patch.names?.[lang] !== undefined) dto[`name_${lang}`] = patch.names[lang];
    if (patch.descriptions?.[lang] !== undefined)
      dto[`description_${lang}`] = patch.descriptions[lang];
    if (patch.shortDescriptions?.[lang] !== undefined)
      dto[`short_description_${lang}`] = patch.shortDescriptions[lang];
    if (patch.metaTitle?.[lang] !== undefined) dto[`meta_title_${lang}`] = patch.metaTitle[lang];
    if (patch.metaDescription?.[lang] !== undefined)
      dto[`meta_description_${lang}`] = patch.metaDescription[lang];
  }
  for (const kind of LINK_KINDS) {
    const ids = patch.links?.[kind];
    // the list replaces the whole kind, in this order; `[]` clears it
    if (ids) dto[LINK_FIELDS[kind]] = ids.map((id) => ({ id }));
  }
  if (patch.attributeValues) dto.attribute_values = patch.attributeValues.map(attributeValueToDto);
  if (patch.categoryId !== undefined)
    dto.product_item_category = patch.categoryId ? { id: patch.categoryId } : null;
  if (patch.brandId !== undefined) dto.brand = patch.brandId ? { id: patch.brandId } : null;
  if (patch.badgeId !== undefined) dto.badge = patch.badgeId ? { id: patch.badgeId } : null;
  if (patch.publishStatus) dto.publish_status = patch.publishStatus;
  if (patch.isActive !== undefined) dto.is_active = patch.isActive;
  if (patch.purchasable !== undefined) dto.purchasable = patch.purchasable;
  if (patch.ikpuCode !== undefined) dto.ikpu_code = patch.ikpuCode;
  if (patch.packageCode !== undefined) dto.package_code = patch.packageCode;
  return dto;
}
