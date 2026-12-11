import { Alert, App, Form } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { getErrorMessage } from "@/shared/api";
import { reportInvalid, useEditorForm } from "@/shared/form";
import { emptyLocalized, failedLang, type ContentLang } from "@/shared/lib/localized";
import { EditorDrawer, ImageField, LangTabs, LocalizedField } from "@/shared/ui";
import { newsHooks } from "../hooks/queries";
import type { NewsInput } from "../model/types";

interface Props {
  /** "new" — create; a number — edit that news item */
  id: number | "new";
  onClose: () => void;
}

/** the slug and the author exist only in Uzbek and Russian (BLD-693) */
const SEO_LANGS = ["uz", "ru"] as const;

type FormValues = Pick<
  NewsInput,
  "title" | "description" | "slug" | "authorName" | "authorPosition"
>;

/** News: translated title and text, and a picture (required when created). */
export function NewsEditor({ id, onClose }: Props) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [form] = Form.useForm<FormValues>();
  const guard = useEditorForm(form);
  const [lang, setLang] = useState<ContentLang>("uz");
  const [file, setFile] = useState<File>();
  const [imageMissing, setImageMissing] = useState(false);

  const editing = id !== "new";
  const detail = newsHooks.useDetail(editing ? id : null);
  const create = newsHooks.useCreate();
  const update = newsHooks.useUpdate();
  const remove = newsHooks.useRemove();
  const item = detail.data;

  const done = {
    onSuccess: () => {
      message.success(t("common.saved"));
      guard.saved();
      onClose();
    },
    onError: guard.showError,
  };

  const handleSave = async () => {
    let values: FormValues;
    try {
      values = await form.validateFields();
    } catch (error) {
      const failed = failedLang(error);
      if (failed) setLang(failed);
      reportInvalid(error, message);
      return;
    }
    if (!editing && !file) return setImageMissing(true);

    const input: NewsInput = { ...values, image: file };
    if (editing) update.mutate({ id, input }, done);
    else create.mutate(input, done);
  };

  const handleDelete = () => {
    if (!editing) return;
    remove.mutate(id, {
      onSuccess: () => {
        message.success(t("common.deleted"));
        guard.saved();
        onClose();
      },
      onError: (error) => message.error(getErrorMessage(error)),
    });
  };

  return (
    <EditorDrawer
      title={item ? item.name : t("publications.newTitle.news")}
      onClose={() => guard.confirmClose(onClose)}
      onSave={() => void handleSave()}
      saving={create.isPending || update.isPending}
      loading={editing && detail.isPending}
      onDelete={editing ? handleDelete : undefined}
      deleting={remove.isPending}
      deleteConfirm={t("publications.deleteConfirm.news")}
    >
      {detail.error ? (
        <Alert type="error" showIcon title={getErrorMessage(detail.error)} />
      ) : (
        <Form
          form={form}
          {...guard.formProps}
          disabled={create.isPending || update.isPending}
          layout="vertical"
          initialValues={{
            title: item?.title ?? emptyLocalized(),
            description: item?.description ?? emptyLocalized(),
            slug: item?.slug ?? emptyLocalized(),
            authorName: item?.authorName ?? emptyLocalized(),
            authorPosition: item?.authorPosition ?? emptyLocalized(),
          }}
        >
          <LangTabs value={lang} onChange={setLang} />
          <LocalizedField
            name="title"
            label={t("publications.fields.title")}
            lang={lang}
            maxLength={450}
            requiredMessage={t("publications.ruRequired")}
          />
          <LocalizedField
            name="description"
            label={t("publications.fields.description")}
            lang={lang}
            kind="rich"
            requiredMessage={t("publications.ruRequired")}
          />
          <LocalizedField
            name="slug"
            label={t("publications.fields.slug")}
            lang={lang}
            maxLength={255}
            optional
            langs={SEO_LANGS}
            extra={t("publications.slugHint")}
            requiredMessage=""
          />
          <LocalizedField
            name="authorName"
            label={t("publications.fields.authorName")}
            lang={lang}
            maxLength={255}
            optional
            langs={SEO_LANGS}
            extra={t("publications.authorHint")}
            requiredMessage=""
          />
          <LocalizedField
            name="authorPosition"
            label={t("publications.fields.authorPosition")}
            lang={lang}
            maxLength={255}
            optional
            langs={SEO_LANGS}
            requiredMessage=""
          />

          <div className="mb-1.5 text-sm">
            {t("publications.fields.image")} {!editing && <span className="text-red-600">*</span>}
          </div>
          <ImageField
            url={item?.image ?? null}
            file={file}
            onPick={(picked) => {
              setFile(picked);
              setImageMissing(false);
            }}
            hint={t("publications.imageHint")}
          />
          {imageMissing && (
            <div className="mt-1 text-xs text-red-600">{t("publications.imageRequired")}</div>
          )}
        </Form>
      )}
    </EditorDrawer>
  );
}
