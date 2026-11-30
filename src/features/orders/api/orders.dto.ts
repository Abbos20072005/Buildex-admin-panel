/** Raw shapes of the Dommaster Admin API (see swagger/admin → schemas Order, OrderList, …). */

export interface OrderCustomerDto {
  id: number;
  full_name?: string;
  phone_number?: string;
}

export interface OrderListDto {
  id: number;
  customer: OrderCustomerDto | null;
  status: number;
  payment_status?: number;
  payment_type?: number | null;
  payment_method?: string | null;
  /** a payment taken by Atmos has a hold: it is an online card payment */
  hold_id?: number | null;
  /** the backend's own answer (BLD-547): `atmos` = card online, `on_delivery` = old orders */
  payment_kind?: "atmos" | "on_delivery";
  delivery_type?: number;
  /** "site" | "ios" | "android" */
  channel?: string | null;
  total_price?: number;
  products_total_price?: number;
  saved_price?: number;
  delivery_price?: string | number | null;
  receiver_name?: string | null;
  receiver_phone?: string | null;
  items_count?: number;
  /** the pickup store of the order (name only is used in the list); null - a delivery */
  pickup_store?: { id: number; name_uz?: string | null; name_ru?: string | null } | null;
  /** ready for pickup and the deadline passed */
  pickup_expired?: boolean;
  manager?: { id: number; full_name: string } | null;
  created_at: string;
  updated_at?: string;
}

/** GET /admin/managers/ */
export interface ManagerDto {
  id: number;
  full_name: string;
  is_active?: boolean;
}

export interface CommentAuthorDto {
  id: number;
  username: string;
  first_name?: string | null;
  last_name?: string | null;
}

/** Item of `comments` in the order detail / response of POST /admin/order-comments/ */
export interface OrderCommentDto {
  id: number;
  author: CommentAuthorDto | null;
  text: string;
  is_system: boolean;
  created_at: string;
}

export interface OrderDto extends OrderListDto {
  manager?: ManagerDto | null;
  comments?: OrderCommentDto[];
  order_location?: {
    id: number;
    name: string;
    location_name: string | null;
    latitude: number;
    longitude: number;
  } | null;
  pickup_branch?: {
    id: number;
    name: string;
    address: string | null;
    phone_number: string | null;
  } | null;
  /** the pickup store as it was when the order was placed; null — a delivery */
  pickup_store?: {
    id: number;
    name_uz?: string | null;
    name_ru?: string | null;
    address_uz?: string | null;
    address_ru?: string | null;
    landmark_uz?: string | null;
    landmark_ru?: string | null;
    phone?: string | null;
    latitude?: number | string | null;
    longitude?: number | string | null;
  } | null;
  /** "Забрать до": how long the store keeps the order */
  pickup_deadline?: string | null;
  /** ready for pickup and the deadline passed */
  pickup_expired?: boolean;
  ready_for_pickup_at?: string | null;
  promocode?: {
    id: number;
    name: string;
    code: string;
    discount_precent: number | null;
    discount_price: number | null;
    expires_at?: string | null;
  } | null;
  items?: {
    id: number;
    quantity?: number;
    product: {
      id: number;
      name: string;
      product_code: string | null;
      price: number;
      discount_price: number | null;
    };
    /** the price of 1 piece when the order was placed, as a decimal string; null - an old line */
    unit_price?: string | number | null;
    /** IKPU (MXIK) code of the line, 17 digits; "" - not set (BLD-541) */
    ikpu_code?: string | null;
  }[];
  ofd_url?: string | null;
  yandex_claim_id?: string | null;
  yandex_claim_status?: string | null;
  /** the Atmos transaction id (BLD-547); the hold id is the same payment */
  atmos_transaction_id?: string | number | null;
  /** the PRO project the order is linked to; null - not linked (BLD-547) */
  project?: { id: number; name?: string | null } | null;
}

export type OrderStatsDto = Partial<
  Record<
    | "total"
    | "pending"
    | "confirmed"
    | "collecting"
    | "delivering"
    | "completed"
    | "canceled"
    | "paid"
    | "revenue"
    | "average_check",
    number
  >
>;

export interface CustomerDto {
  id: number;
  full_name?: string;
  phone_number?: string;
  email?: string | null;
  role?: string;
  verified?: boolean;
  is_blocked?: boolean;
  orders_count?: number;
  total_purchase?: number;
  created_at?: string;
}

export interface BranchDto {
  id: number;
  name: string;
}
