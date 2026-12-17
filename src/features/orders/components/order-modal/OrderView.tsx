import { Alert, App, Card, Skeleton } from "antd";
import { useTranslation } from "react-i18next";
import { IkpuHistoryList } from "@/features/products";
import { getErrorMessage } from "@/shared/api";
import { useOrderQuery, useUpdateOrder } from "../../hooks/queries";
import { itemsWithoutIkpu, missingIkpuOfError } from "../../lib/ikpu";
import type { OrderPatch } from "../../model/types";
import { CommentsCard } from "./CommentsCard";
import { CustomerCard } from "./CustomerCard";
import { FulfillmentCard } from "./FulfillmentCard";
import { ManagerCard } from "./ManagerCard";
import { OrderItemsCard } from "./OrderItemsCard";
import { OrderModalHeader } from "./OrderModalHeader";
import { OrderProgressCard } from "./OrderProgressCard";
import { PaymentCard } from "./PaymentCard";

interface Props {
  orderId: number;
}

function LoadingState() {
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
      <Card>
        <Skeleton active paragraph={{ rows: 6 }} />
      </Card>
      <Card>
        <Skeleton active paragraph={{ rows: 4 }} />
      </Card>
    </div>
  );
}

/** Full order view: items, status flow, customer, fulfillment and payment. */
export function OrderView({ orderId }: Props) {
  const { t } = useTranslation();
  const { message, modal } = App.useApp();
  const { data: order, isPending, error } = useOrderQuery(orderId);
  const updateOrder = useUpdateOrder();

  const showMissingIkpu = (names: string[]) =>
    modal.error({
      title: t("orders.modal.ikpuBlockedTitle"),
      content: (
        <div>
          <p className="mt-0">{t("orders.modal.ikpuBlockedText")}</p>
          <ul className="m-0 pl-5">
            {names.map((name, index) => (
              <li key={`${name}-${index}`}>{name}</li>
            ))}
          </ul>
        </div>
      ),
    });

  const handleUpdate = (patch: OrderPatch) => {
    // An order is not confirmed while a line has no IKPU code: the receipt needs it (BLD-542)
    const missing = order ? itemsWithoutIkpu(order) : [];
    if (order?.status === "new" && patch.status && patch.status !== "cancelled" && missing.length) {
      showMissingIkpu(missing.map((item) => item.name));
      return;
    }

    updateOrder.mutate(
      { id: orderId, patch },
      {
        onSuccess: () => message.success(t("orders.toast.saved")),
        onError: (err) => {
          // the server refused to confirm: it names the lines without a code
          const names = missingIkpuOfError(err);
          if (names) showMissingIkpu(names);
          else message.error(getErrorMessage(err));
        },
      },
    );
  };

  const saving = updateOrder.isPending;

  return (
    <>
      <div className="mb-4">
        <OrderModalHeader orderId={orderId} order={order} saving={saving} onUpdate={handleUpdate} />
      </div>
      {error ? (
        <Alert
          type="error"
          showIcon
          title={t("orders.modal.loadError")}
          description={getErrorMessage(error)}
        />
      ) : isPending || !order ? (
        <LoadingState />
      ) : (
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
          {/* the status first, on the full width: it is what the manager comes here to change */}
          <div className="min-w-0 xl:col-span-2">
            <OrderProgressCard order={order} saving={saving} onUpdate={handleUpdate} />
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <OrderItemsCard order={order} />
            <CommentsCard order={order} />
            {order.items.some((item) => item.ikpuCode !== undefined) && (
              <Card title={t("orders.modal.ikpuHistory")}>
                <IkpuHistoryList order={order.id} />
              </Card>
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <CustomerCard order={order} />
            <FulfillmentCard order={order} />
            <PaymentCard order={order} />
            <ManagerCard order={order} saving={saving} onUpdate={handleUpdate} />
          </div>
        </div>
      )}
    </>
  );
}
