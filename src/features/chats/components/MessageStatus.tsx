import { ClockIcon, ExclamationIcon } from "@/shared/icons";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";

export type DeliveryState = "sending" | "sent" | "read" | "failed";

/** One tick: the answer is saved on the server, the customer has not read it yet. */
export function Tick({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M3 8.5l3.2 3.2L13 5" />
    </svg>
  );
}

/** Two ticks: the customer has read the answer. */
export function DoubleTick({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 16"
      width="17.5"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M2 8.5l3.2 3.2L12 5M9 11.2l.5.5L17 5" />
    </svg>
  );
}

/**
 * Clock while an answer is being sent, one tick when it is saved, two when the customer has read
 * it (`readAt` in the tooltip), a red mark when it failed.
 */
export function MessageStatus({ state, readAt }: { state: DeliveryState; readAt?: string | null }) {
  const { t } = useTranslation();
  const label =
    state === "read" && readAt
      ? t("chats.status.readAt", { time: dayjs(readAt).format("DD.MM HH:mm") })
      : t(`chats.status.${state}`);
  return (
    <span title={label} aria-label={label} className="inline-flex items-center">
      {state === "sending" ? (
        <ClockIcon className="text-[12px]" />
      ) : state === "failed" ? (
        <ExclamationIcon className="text-[12px] text-red-300" />
      ) : state === "read" ? (
        <DoubleTick />
      ) : (
        <Tick />
      )}
    </span>
  );
}
