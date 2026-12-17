import { Alert, Card, Select, Steps } from "antd";
import { useTranslation } from "react-i18next";
import { formatDateTime } from "@/shared/lib/format";
import { orderFlow, statusesFor } from "../../model/constants";
import type { OrderDetail, OrderPatch, OrderStatus } from "../../model/types";

interface Props {
  order: OrderDetail;
  saving: boolean;
  onUpdate: (patch: OrderPatch) => void;
}

export function OrderProgressCard({ order, saving, onUpdate }: Props) {
  const { t } = useTranslation();
  const flow = orderFlow(order.fulfillment);
  const current = flow.indexOf(order.status);

  return (
    <Card
      title={t("orders.modal.progress")}
      extra={
        <Select<OrderStatus>
          className="w-44"
          aria-label={t("orders.modal.changeStatus")}
          value={order.status}
          disabled={saving}
          options={statusesFor(order.fulfillment).map((status) => ({
            value: status,
            label: t(`status.${status}`),
          }))}
          onChange={(status) => onUpdate({ status })}
        />
      }
    >
      {order.status === "cancelled" ? (
        <Alert
          type="error"
          showIcon
          title={`${t("status.cancelled")} · ${formatDateTime(order.updatedAt)}`}
        />
      ) : (
        <Steps
          size="small"
          current={current}
          items={flow.map((status, index) => ({
            title: t(`status.${status}`),
            content:
              index === 0
                ? formatDateTime(order.createdAt)
                : index === current
                  ? formatDateTime(order.updatedAt)
                  : undefined,
          }))}
        />
      )}
    </Card>
  );
}
