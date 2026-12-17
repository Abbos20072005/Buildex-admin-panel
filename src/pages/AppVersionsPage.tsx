import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Card, Form, Input, Spin } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import {
  appVersionsApi,
  type AppVersion,
  type AppVersionPatch,
} from "@/features/company/api/appVersions.api";
import { ApiError, getErrorMessage } from "@/shared/api";
import { formatDateTime } from "@/shared/lib/format";

const QUERY_KEY = ["app-versions"];
const PLATFORMS = { ios: "iOS", android: "Android" };
type Field = keyof AppVersionPatch;

/** Sozlamalar → Ilova versiyalari: which app versions are offered or forced to update. */
export function AppVersionsPage() {
  const { t } = useTranslation();
  const query = useQuery({
    queryKey: QUERY_KEY,
    queryFn: appVersionsApi.list,
    // a refetch must not drop what is being typed
    refetchOnWindowFocus: false,
  });

  if (query.error && !query.data)
    return (
      <Alert
        type="error"
        showIcon
        title={t("appVersions.loadError")}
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

  return (
    <div className="flex max-w-5xl flex-col gap-4">
      <Alert type="info" showIcon title={t("appVersions.hint")} />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {query.data.map((version) => (
          <VersionCard key={`${version.platform}-${version.updated_at}`} version={version} />
        ))}
      </div>
    </div>
  );
}

function VersionCard({ version }: { version: AppVersion }) {
  const { t } = useTranslation();
  const { message, modal } = App.useApp();
  const queryClient = useQueryClient();
  const [form] = Form.useForm<Record<Field, string>>();
  const name = PLATFORMS[version.platform];

  const save = useMutation({
    mutationFn: (patch: AppVersionPatch) => appVersionsApi.update(version.platform, patch),
    onSuccess: (data) => {
      queryClient.setQueryData<AppVersion[]>(QUERY_KEY, (list) =>
        list?.map((item) => (item.platform === data.platform ? data : item)),
      );
      void message.success(t("common.saved"));
    },
    onError: (error) => {
      // `{min_version: ["..."]}` goes under its field
      if (error instanceof ApiError && error.status === 400 && error.body) {
        form.setFields(
          Object.entries(error.body as Record<string, string[]>).map(([field, errors]) => ({
            name: field as Field,
            errors: [errors].flat(),
          })),
        );
      }
      void message.error(getErrorMessage(error));
    },
  });

  const submit = (values: Record<Field, string>) => {
    const patch: AppVersionPatch = {};
    for (const field of Object.keys(values) as Field[]) {
      const next = values[field].trim();
      if (next !== version[field]) patch[field] = next;
    }
    if (!Object.keys(patch).length) return;
    // a raised minimum locks everyone on an older app out
    if (patch.min_version) {
      modal.confirm({
        title: t("appVersions.confirmTitle", { platform: name }),
        content: t("appVersions.confirmText", { version: patch.min_version }),
        okText: t("common.save"),
        okButtonProps: { danger: true },
        cancelText: t("common.cancel"),
        onOk: () => save.mutate(patch),
      });
    } else save.mutate(patch);
  };

  const versionField = (field: "latest_version" | "min_version") => (
    <Form.Item
      name={field}
      label={t(`appVersions.${field}`)}
      extra={t(`appVersions.${field}_hint`)}
      rules={[{ pattern: /^\s*(\d+(\.\d+){0,3})?\s*$/, message: t("appVersions.format") }]}
    >
      <Input placeholder="1.4.2" maxLength={30} />
    </Form.Item>
  );

  return (
    <Card title={name}>
      <Form
        form={form}
        name={version.platform}
        layout="vertical"
        initialValues={{
          latest_version: version.latest_version,
          min_version: version.min_version,
          message_uz: version.message_uz,
          message_ru: version.message_ru,
        }}
        onFinish={submit}
      >
        {versionField("latest_version")}
        {versionField("min_version")}
        {(["message_uz", "message_ru"] as const).map((field) => (
          <Form.Item key={field} name={field} label={t(`appVersions.${field}`)}>
            <Input.TextArea maxLength={1000} showCount autoSize={{ minRows: 2, maxRows: 6 }} />
          </Form.Item>
        ))}
        <Form.Item label={t("appVersions.storeUrl")}>
          {version.store_url ? (
            <a href={version.store_url} target="_blank" rel="noreferrer" className="break-all">
              {version.store_url}
            </a>
          ) : (
            <span className="text-slate-500">{t("appVersions.noStoreUrl")}</span>
          )}{" "}
          <Link to="/settings/company">{t("appVersions.changeStoreUrl")}</Link>
        </Form.Item>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button type="primary" htmlType="submit" loading={save.isPending}>
            {t("common.save")}
          </Button>
          {version.updated_at && (
            <span className="text-xs text-slate-500">
              {t("appVersions.updatedAt", { date: formatDateTime(version.updated_at) })}
            </span>
          )}
        </div>
      </Form>
    </Card>
  );
}
