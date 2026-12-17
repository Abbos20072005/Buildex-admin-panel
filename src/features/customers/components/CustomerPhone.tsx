import { formatPhone } from "@/shared/lib/format";
import { useCustomerPhone } from "../hooks/queries";

/** A customer's whole phone number as text; a masked one is asked from reveal-phone/. */
export function CustomerPhone({ id, phone }: { id: number | null; phone: string }) {
  return <>{formatPhone(useCustomerPhone(id, phone))}</>;
}
