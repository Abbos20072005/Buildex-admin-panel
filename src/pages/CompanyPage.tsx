import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Card, Form, Input, InputNumber, Spin, Switch } from "antd";
import type { Rule } from "antd/es/form";
import { useTranslation } from "react-i18next";
import { companyApi, type SiteInfo } from "@/features/company/api/company.api";
import { ApiError, getErrorMessage } from "@/shared/api";

const QUERY_KEY = ["site-info"];

/** an emptied field of these is `null`; the text fields are sent as `""` */
const NULLABLE = [
  "telegram",
  "instagram",
  "facebook",
  "youtube",
  "telegram_support",
  "google_play_url",
  "app_store_url",
] as const;

type TextField = Exclude<keyof SiteInfo, "free_delivery_from" | "pickup_enabled" | "updated_at">;
type Values = Record<TextField, string> & {
  free_delivery_from: number | null;
  pickup_enabled: boolean;
};

const COMPANY_FIELDS: { name: TextField; max: number; rules?: Rule[] }[] = [
  { name: "legal_name_uz", max: 255 },
  { name: "legal_name_ru", max: 255 },
  { name: "inn", max: 20, rules: [{ pattern: /^[\d\s]*$/ }] },
  { name: "email", max: 254, rules: [{ type: "email" }] },
  { name: "phone_number", max: 20 },
  { name: "additional_phone_number", max: 20 },
  { name: "address_uz", max: 500 },
  { name: "address_ru", max: 500 },
  { name: "working_hours_uz", max: 255 },
  { name: "working_hours_ru", max: 255 },
];

const toValues = (info: SiteInfo): Values => {
  const values = Object.fromEntries(
    [...COMPANY_FIELDS.map((f) => f.name), ...NULLABLE].map((name) => [name, info[name] ?? ""]),
  ) as Record<TextField, string>;
  return {
    ...values,
    free_delivery_from: info.free_delivery_from === null ? null : Number(info.free_delivery_from),
    pickup_enabled: info.pickup_enabled,
  };
};

/** only what differs from the record, in the form the API takes */
const toPatch = (values: Values, info: SiteInfo): Partial<SiteInfo> => {
  const before = toValues(info);
  const patch: Record<string, unknown> = {};
  for (const key of Object.keys(before) as (keyof Values)[]) {
    const value = values[key];
    const next = typeof value === "string" ? value.trim() : value;
    if (next === before[key]) continue;
    if (key === "free_delivery_from") patch[key] = next === null ? null : String(next);
    else if ((NULLABLE as readonly string[]).includes(key)) patch[key] = next || null;
    else patch[key] = next;
  }
  return patch as Partial<SiteInfo>;
};

/** Sozlamalar → Kompaniya: what the site and the app show from `base/info/` (BLD-699). */
export function CompanyPage() {
  const { t } = useTranslation();
  const query = useQuery({
    queryKey: QUERY_KEY,
    queryFn: companyApi.get,
    // the form is rebuilt from a new record: a refetch must not drop what is being typed
    refetchOnWindowFocus: false,
  });

  if (query.error && !query.data)
    return (
      <Alert
        type="error"
        showIcon
        title={t("company.loadError")}
        description={getErrorMessage(query.error)}
        action={<Button onClick={() => void query.refetch()}>{t("company.retry")}</Button>}
      />
    );
  if (!query.data)
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <Spin size="large" />
      </div>
    );

  return <CompanyForm key={query.data.updated_at} info={query.data} />;
}

function CompanyForm({ info }: { info: SiteInfo }) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [form] = Form.useForm<Values>();

  const save = useMutation({
    mutationFn: companyApi.update,
    onSuccess: (data) => {
      queryClient.setQueryData(QUERY_KEY, data);
      void message.success(t("common.saved"));
    },
    onError: (error) => {
      // `{inn: ["..."]}` goes under its field
      if (error instanceof ApiError && error.status === 400 && error.body) {
        form.setFields(
          Object.entries(error.body as Record<string, string[]>).map(([name, errors]) => ({
            name: name as keyof Values,
            errors: [errors].flat(),
          })),
        );
      }
      void message.error(getErrorMessage(error));
    },
  });

  const submit = (values: Values) => {
    const patch = toPatch(values, info);
    if (Object.keys(patch).length) save.mutate(patch);
  };

  const field = (name: TextField, max: number, rules?: Rule[]) => (
    <Form.Item key={name} name={name} label={t(`company.fields.${name}`)} rules={rules}>
      <Input maxLength={max} />
    </Form.Item>
  );

  return (
    <Form
      form={form}
      layout="vertical"
      initialValues={toValues(info)}
      onFinish={submit}
      className="flex max-w-4xl flex-col gap-4"
    >
      <Card title={t("company.company")}>
        <div className="grid gap-x-4 md:grid-cols-2">
          {COMPANY_FIELDS.map((f) => field(f.name, f.max, f.rules))}
          {NULLABLE.map((name) => field(name, 500, [{ type: "url" }]))}
        </div>
      </Card>
      <Card title={t("company.order")}>
        <Form.Item
          name="free_delivery_from"
          label={t("company.freeDeliveryFrom")}
          extra={t("company.freeDeliveryHint")}
        >
          <InputNumber<number>
            className="w-60!"
            min={0}
            precision={0}
            suffix={t("common.sum")}
            formatter={(v) => `${v ?? ""}`.replace(/\B(?=(\d{3})+(?!\d))/g, " ")}
            // an empty text stays empty, so a cleared field is `null`, not 0
            parser={(v) => (v ?? "").replace(/\s/g, "") as unknown as number}
          />
        </Form.Item>
        <Form.Item
          name="pickup_enabled"
          label={t("company.pickup")}
          extra={t("company.pickupHint")}
          valuePropName="checked"
        >
          <Switch />
        </Form.Item>
      </Card>
      <div>
        <Button type="primary" htmlType="submit" loading={save.isPending}>
          {t("common.save")}
        </Button>
      </div>
    </Form>
  );
}
