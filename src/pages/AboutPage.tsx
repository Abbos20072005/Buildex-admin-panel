import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Card, Form, Segmented, Spin } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { aboutApi, type AboutUs, type AboutUsPatch } from "@/features/company/api/about.api";
import { ApiError, getErrorMessage } from "@/shared/api";
import { formatDateTime } from "@/shared/lib/format";
import { failedLang, type ContentLang } from "@/shared/lib/localized";
import { LocalizedField } from "@/shared/ui/LocalizedField";

const QUERY_KEY = ["about-us"];
const LANGS = ["uz", "ru"] as const;
const FIELDS = ["description", "meta_title", "meta_description"] as const;
type Values = Record<(typeof FIELDS)[number], Record<(typeof LANGS)[number], string>>;

const toValues = (about: AboutUs) =>
  Object.fromEntries(
    FIELDS.map((field) => [
      field,
      { uz: about[`${field}_uz`] ?? "", ru: about[`${field}_ru`] ?? "" },
    ]),
  ) as Values;

/** Kontent → Kompaniya haqida: the text and SEO of the site's /about page (BLD-732). */
export function AboutPage() {
  const { t } = useTranslation();
  const query = useQuery({
    queryKey: QUERY_KEY,
    queryFn: aboutApi.get,
    // a refetch must not drop what is being typed
    refetchOnWindowFocus: false,
  });

  if (query.error && !query.data)
    return (
      <Alert
        type="error"
        showIcon
        title={t("about.loadError")}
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

  return <AboutForm key={query.data.updated_at} about={query.data} />;
}

function AboutForm({ about }: { about: AboutUs }) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [form] = Form.useForm<Values>();
  const [lang, setLang] = useState<ContentLang>("uz");

  const save = useMutation({
    mutationFn: aboutApi.update,
    onSuccess: (data) => {
      queryClient.setQueryData(QUERY_KEY, data);
      void message.success(t("common.saved"));
    },
    onError: (error) => {
      // `{description_ru: ["..."]}` goes under its field
      if (error instanceof ApiError && error.status === 400 && error.body) {
        form.setFields(
          Object.entries(error.body as Record<string, string[]>).map(([key, errors]) => ({
            name: [key.slice(0, -3), key.slice(-2)] as ["description", "ru"],
            errors: [errors].flat(),
          })),
        );
      }
      void message.error(getErrorMessage(error));
    },
  });

  const submit = (values: Values) => {
    const before = toValues(about);
    const patch: Record<string, string | null> = {};
    for (const field of FIELDS)
      for (const code of LANGS) {
        const next = values[field][code].trim();
        if (next !== before[field][code].trim()) patch[`${field}_${code}`] = next || null;
      }
    if (Object.keys(patch).length) save.mutate(patch as AboutUsPatch);
  };

  const field = (name: (typeof FIELDS)[number], kind: "text" | "rich", optional: boolean) => (
    <LocalizedField
      name={name}
      label={t(`about.${name}`)}
      lang={lang}
      langs={LANGS}
      kind={kind}
      optional={optional}
      requiredMessage={t("about.required")}
    />
  );

  return (
    <Form
      form={form}
      layout="vertical"
      initialValues={toValues(about)}
      onFinish={submit}
      // the field with the error may be on the other language tab
      onFinishFailed={(info) => setLang(failedLang(info) ?? lang)}
      className="flex max-w-4xl flex-col gap-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented<ContentLang>
          value={lang}
          onChange={setLang}
          options={LANGS.map((code) => ({ value: code, label: code.toUpperCase() }))}
        />
        <div className="flex flex-wrap items-center gap-3 text-sm">
          {about.updated_at && (
            <span className="text-slate-500">
              {t("about.updatedAt", { date: formatDateTime(about.updated_at) })}
            </span>
          )}
          <span>{t("about.view")}</span>
          {["ru", "uz"].map((code) => (
            <a
              key={code}
              href={`https://buildex.uz/${code}/about`}
              target="_blank"
              rel="noreferrer"
            >
              /{code}/about
            </a>
          ))}
        </div>
      </div>
      <Card title={t("about.content")}>
        {field("description", "rich", false)}
        <p className="m-0 text-xs text-slate-500">{t("about.uzHint")}</p>
      </Card>
      <Card title="SEO">
        {field("meta_title", "text", true)}
        {field("meta_description", "text", true)}
        <p className="m-0 text-xs text-slate-500">{t("about.seoHint")}</p>
      </Card>
      <div>
        <Button type="primary" htmlType="submit" loading={save.isPending}>
          {t("common.save")}
        </Button>
      </div>
    </Form>
  );
}
