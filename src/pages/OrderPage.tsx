import { Navigate, useParams } from "react-router-dom";
import { OrderView } from "@/features/orders";

/** /orders/:id — one order: items, status flow, customer, fulfillment and payment. */
export function OrderPage() {
  const id = Number(useParams().id);
  if (!Number.isInteger(id) || id <= 0) return <Navigate to="/orders" replace />;
  return <OrderView key={id} orderId={id} />;
}
