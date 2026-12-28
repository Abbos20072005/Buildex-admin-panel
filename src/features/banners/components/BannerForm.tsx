import { ProfessionSelect } from "@/features/professions";
import { ChevronLeftIcon } from "@/shared/icons";
import {
  App,
  Button,
  DatePicker,
  Form,
  Input,
  Popconfirm,
  Segmented,
  Select,
  Switch,
  Tag,
} from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { getErrorMessage } from "@/shared/api";
import { reportInvalid, useEditorForm } from "@/shared/form";
import { useObjectUrl } from "@/shared/lib/useObjectUrl";
import { WidgetCard } from "@/shared/ui";
import { BannerContentCard } from "./BannerContentCard";
import { BannerImageDrop } from "./BannerImageDrop";
import {
  useCreateBanner,
  useDeleteBanner,
  useSetBannerVisible,
  useUpdateBanner,
} from "../hooks/queries";
import {
  BANNERS_PATH,
  LINK_TYPES,
  PLACEMENTS,
  STATUS_COLOR,
  TARGET_LINK_TYPES,
} from "../model/constants";
import {
  IMAGE_SLOT,
  type Banner,
  type BannerFiles,
  type BannerInput,
  type BannerLang,
  type BannerPlacement,
  type ImageSlot,
  type LinkType,
  type TargetModel,
} from "../model/types";
import { BannerPreview, BannerReadiness } from "./BannerAside";
import { TargetField } from "./TargetField";

/** Editable state of the form; the dates are dayjs, the target is "model:id". */
interface FormValues {
  professionIds: number[];
  name: string;
  placement: BannerPlacement;
  showOnSite: boolean;
  showOnIos: boolean;
  showOnAndroid: boolean;
  linkType: LinkType;
  target?: string;
  page: string;
  link: string;
  startsAt: Dayjs | null;
  endsAt: Dayjs | null;
}

const DATE_FORMAT = "DD.MM.YYYY HH:mm";
const API_FORMAT = "YYYY-MM-DDTHH:mm:ss";
const MAX_SIZE_MB = 5;

const initialValues = (banner: Banner | null): FormValues => ({
  name: banner?.nameRu || banner?.name || "",
  placement: banner?.placement ?? "home_top",
  professionIds: banner?.professionIds ?? [],
  showOnSite: banner?.showOnSite ?? true,
  showOnIos: banner?.showOnIos ?? true,
  showOnAndroid: banner?.showOnAndroid ?? true,
  linkType: banner?.linkType ?? "category",
  target: banner?.target ? `${banner.target.model}:${banner.target.id}` : undefined,
  page: banner?.page ?? "",
  link: banner?.link ?? "",
  startsAt: banner ? dayjs(banner.startsAt) : null,
  endsAt: banner?.endsAt ? dayjs(banner.endsAt) : null,
});

const hasAddress = (values: Partial<FormValues>) => {
  switch (values.linkType) {
    case "page":
      return !!values.page?.trim().startsWith("/");
    case "url":
      return /^https?:\/\/\S+$/.test(values.link?.trim() ?? "");
    default:
      return !!values.target;
  }
};

type Kind = "desktop" | "mobile";

/**
 * Create / edit page of a banner: the form on the left, the preview and a checklist on the
 * right. The pictures carry text, so every language has its own pair (wide + square); they go
 * together with the form (multipart). The Russian wide one is required, the Uzbek ones are
 * optional: without them an Uzbek customer gets the Russian pictures.
 */
export function BannerForm({ banner }: { banner: Banner | null }) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [form] = Form.useForm<FormValues>();
  const guard = useEditorForm(form);
  const [files, setFilesState] = useState<BannerFiles>({});
  const setFiles: typeof setFilesState = (next) => {
    setFilesState(next);
    guard.markDirty();
  };

  const create = useCreateBanner();
  const update = useUpdateBanner();
  const setVisible = useSetBannerVisible();
  const remove = useDeleteBanner();

  const values = Form.useWatch((all: FormValues) => all, { form, preserve: true }) as
    Partial<FormValues> | undefined;
  const linkType = values?.linkType ?? banner?.linkType ?? "category";

  /** the language whose pictures the card and the preview show */
  const [lang, setLang] = useState<BannerLang>("ru");
  const fileUrls: Record<ImageSlot, string | null> = {
    desktopUz: useObjectUrl(files.desktopUz),
    desktopRu: useObjectUrl(files.desktopRu),
    mobileUz: useObjectUrl(files.mobileUz),
    mobileRu: useObjectUrl(files.mobileRu),
  };
  /** the saved picture of a slot; null when there is none or it was removed here */
  const savedOf = (kind: Kind, l: BannerLang): string | null =>
    files.clear?.[IMAGE_SLOT[kind][l]] ? null : (banner?.pictures[l][kind] ?? null);
  const shownOf = (kind: Kind, l: BannerLang): string | null =>
    fileUrls[IMAGE_SLOT[kind][l]] ?? savedOf(kind, l);
  // what a customer of the chosen language sees: Uzbek without its own picture shows the Russian
  const previewOf = (kind: Kind): string | null =>
    shownOf(kind, lang) ?? (lang === "uz" ? shownOf(kind, "ru") : null);

  const readiness = [
    { key: "desktop", done: !!shownOf("desktop", "ru") },
    {
      key: "channel",
      done: !!(values?.showOnSite || values?.showOnIos || values?.showOnAndroid),
    },
    { key: "address", done: hasAddress(values ?? {}) },
    { key: "start", done: !!values?.startsAt },
  ];

  const handleSave = async () => {
    try {
      await form.validateFields();
    } catch (error) {
      reportInvalid(error, message);
      return;
    }
    const v = form.getFieldsValue(true) as FormValues;
    if (readiness.some((item) => !item.done)) {
      message.error(t("banners.readiness.incomplete"));
      return;
    }
    if (v.endsAt && v.startsAt && !v.endsAt.isAfter(v.startsAt)) {
      message.error(t("banners.endBeforeStart"));
      return;
    }
    let target: BannerInput["target"] = null;
    if (TARGET_LINK_TYPES.includes(v.linkType) && v.target) {
      const [model, id] = v.target.split(":");
      target = { model: model as TargetModel, id: Number(id) };
    }
    const input: BannerInput = {
      name: v.name,
      placement: v.placement,
      professionIds: v.professionIds,
      showOnSite: v.showOnSite,
      showOnIos: v.showOnIos,
      showOnAndroid: v.showOnAndroid,
      linkType: v.linkType,
      target,
      page: v.page,
      link: v.link,
      startsAt: (v.startsAt as Dayjs).format(API_FORMAT),
      endsAt: v.endsAt ? v.endsAt.format(API_FORMAT) : null,
      isVisible: banner?.isVisible ?? true,
    };
    const done = {
      onSuccess: (saved: Banner) => {
        message.success(t("banners.saved"));
        guard.saved();
        navigate(banner ? BANNERS_PATH : `${BANNERS_PATH}/${saved.id}`, { replace: !banner });
        setFilesState({});
      },
      onError: guard.showError,
    };
    if (banner) update.mutate({ banner, input, files }, done);
    else create.mutate({ input, files }, done);
  };

  const pick = (slot: ImageSlot) => (file: File) => {
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      message.error(t("common.imageTooBig", { size: MAX_SIZE_MB }));
      return;
    }
    setFiles((current) => ({
      ...current,
      [slot]: file,
      clear: { ...current.clear, [slot]: false },
    }));
  };

  /** a picked file is dropped; a saved picture is marked to be removed on save */
  const removePicture = (kind: Kind) => {
    const slot = IMAGE_SLOT[kind][lang];
    setFiles((current) => ({
      ...current,
      [slot]: undefined,
      clear: { ...current.clear, [slot]: !!banner?.pictures[lang][kind] },
    }));
  };
  // the Russian wide picture is required: it can be replaced, not removed
  const canRemove = (kind: Kind) =>
    IMAGE_SLOT[kind][lang] !== "desktopRu" &&
    (!!files[IMAGE_SLOT[kind][lang]] || !!savedOf(kind, lang));

  const toggleArchive = () => {
    if (!banner) return;
    setVisible.mutate(
      { id: banner.id, isVisible: !banner.isVisible },
      {
        onSuccess: () => message.success(t("banners.saved")),
        onError: (error) => message.error(getErrorMessage(error)),
      },
    );
  };

  const handleDelete = () => {
    if (!banner) return;
    remove.mutate(banner.id, {
      onSuccess: () => {
        message.success(t("banners.deleted"));
        guard.saved();
        navigate(BANNERS_PATH);
      },
      onError: (error) => message.error(getErrorMessage(error)),
    });
  };

  const required = (label: string) => (
    <>
      {label} <span className="text-red-600">*</span>
    </>
  );

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link to={BANNERS_PATH} className="text-sm font-semibold">
            <ChevronLeftIcon className="mr-1 text-xs" />
            {t("banners.back")}
          </Link>
          <h1 className="m-0 mt-1 flex items-center gap-3 text-2xl font-bold tracking-tight">
            {banner ? banner.name : t("banners.newTitle")}
            {banner && (
              <Tag
                color={STATUS_COLOR[banner.status]}
                variant="filled"
                className="m-0 font-semibold"
              >
                {t(`banners.status.${banner.status}`)}
              </Tag>
            )}
          </h1>
          {banner && <div className="font-mono text-xs text-slate-400">{banner.code}</div>}
        </div>
        <div className="flex flex-wrap gap-2">
          {banner && (
            <>
              <Popconfirm
                title={t("banners.deleteConfirm")}
                okText={t("common.delete")}
                okButtonProps={{ danger: true }}
                cancelText={t("common.cancel")}
                onConfirm={handleDelete}
              >
                <Button danger loading={remove.isPending}>
                  {t("common.delete")}
                </Button>
              </Popconfirm>
              <Button loading={setVisible.isPending} onClick={toggleArchive}>
                {t(banner.isVisible ? "banners.archive" : "banners.unarchive")}
              </Button>
            </>
          )}
          <Button
            type="primary"
            loading={create.isPending || update.isPending}
            onClick={() => void handleSave()}
          >
            {t("banners.save")}
          </Button>
        </div>
      </div>

      <Form
        form={form}
        {...guard.formProps}
        disabled={create.isPending || update.isPending}
        layout="vertical"
        initialValues={initialValues(banner)}
        className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_420px]"
      >
        <div className="flex min-w-0 flex-col gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="grid gap-x-4 sm:grid-cols-2">
              <Form.Item
                name="name"
                label={required(t("banners.name"))}
                extra={t("banners.nameHint")}
                rules={[{ required: true, whitespace: true, message: t("banners.required") }]}
              >
                <Input maxLength={255} />
              </Form.Item>
              <Form.Item name="professionIds" label={t("professions.forWhom")}>
                <ProfessionSelect />
              </Form.Item>
              <Form.Item
                name="placement"
                label={required(t("banners.placement"))}
                extra={t(
                  `banners.placementHints.${values?.placement ?? banner?.placement ?? "home_top"}`,
                )}
              >
                <Select
                  options={PLACEMENTS.map((value) => ({
                    value,
                    label: t(`banners.placements.${value}`),
                  }))}
                />
              </Form.Item>
            </div>

            <Form.Item label={required(t("banners.channelsLabel"))}>
              <div className="flex flex-wrap gap-6">
                {(
                  [
                    ["showOnSite", t("banners.channels.site")],
                    ["showOnIos", "iOS"],
                    ["showOnAndroid", "Android"],
                  ] as const
                ).map(([name, label]) => (
                  <label key={name} className="flex items-center gap-2">
                    <Form.Item name={name} valuePropName="checked" noStyle>
                      <Switch />
                    </Form.Item>
                    {label}
                  </label>
                ))}
              </div>
            </Form.Item>

            <Form.Item name="linkType" label={required(t("banners.linkType"))}>
              <Segmented<LinkType>
                block
                options={LINK_TYPES.map((value) => ({
                  value,
                  label: t(`banners.linkTypes.${value}`),
                }))}
                onChange={() => form.setFieldsValue({ target: undefined })}
              />
            </Form.Item>

            {TARGET_LINK_TYPES.includes(linkType) && (
              <Form.Item
                key={linkType}
                name="target"
                label={required(t("banners.address"))}
                rules={[{ required: true, message: t("banners.required") }]}
              >
                <TargetField linkType={linkType} current={banner?.target ?? null} />
              </Form.Item>
            )}
            {linkType === "page" && (
              <Form.Item
                name="page"
                label={required(t("banners.address"))}
                extra={t("banners.pageHint")}
                rules={[
                  { required: true, message: t("banners.required") },
                  { pattern: /^\//, message: t("banners.pageHint") },
                ]}
              >
                <Input className="font-mono" placeholder="/pro" />
              </Form.Item>
            )}
            {linkType === "url" && (
              <Form.Item
                name="link"
                label={required(t("banners.address"))}
                extra={t("banners.urlHint")}
                rules={[
                  { required: true, message: t("banners.required") },
                  { pattern: /^https?:\/\/\S+$/, message: t("banners.urlHint") },
                ]}
              >
                <Input className="font-mono" placeholder="https://" />
              </Form.Item>
            )}

            <div className="grid gap-x-4 sm:grid-cols-2">
              <Form.Item
                name="startsAt"
                label={required(t("banners.startsAt"))}
                rules={[{ required: true, message: t("banners.required") }]}
              >
                <DatePicker
                  showTime={{ format: "HH:mm" }}
                  format={DATE_FORMAT}
                  className="w-full"
                />
              </Form.Item>
              <Form.Item name="endsAt" label={t("banners.endsAt")} extra={t("banners.timezone")}>
                <DatePicker
                  showTime={{ format: "HH:mm" }}
                  format={DATE_FORMAT}
                  className="w-full"
                  allowClear
                />
              </Form.Item>
            </div>
          </div>

          <BannerContentCard
            lang={lang}
            onLangChange={setLang}
            images={
              <>
                {/* key: the picked file of one language must not show in the other one's area */}
                <div key={lang} className="flex gap-4">
                  <BannerImageDrop
                    label={
                      lang === "ru"
                        ? required(t("banners.desktopImage"))
                        : t("banners.desktopImage")
                    }
                    wide
                    url={savedOf("desktop", lang)}
                    file={files[IMAGE_SLOT.desktop[lang]]}
                    onPick={pick(IMAGE_SLOT.desktop[lang])}
                  />
                  <BannerImageDrop
                    label={t("banners.mobileImage")}
                    url={savedOf("mobile", lang)}
                    file={files[IMAGE_SLOT.mobile[lang]]}
                    onPick={pick(IMAGE_SLOT.mobile[lang])}
                  />
                </div>
                <div className="mt-1 flex flex-wrap gap-x-4">
                  {(["desktop", "mobile"] as const).map(
                    (kind) =>
                      canRemove(kind) && (
                        <Button
                          key={kind}
                          type="link"
                          size="small"
                          className="px-0"
                          onClick={() => removePicture(kind)}
                        >
                          {t(`banners.remove.${kind}`)}
                        </Button>
                      ),
                  )}
                </div>
                <p className="m-0 mt-2 text-xs text-slate-500">
                  {t(lang === "ru" ? "banners.ruRequired" : "banners.uzFallback")}
                </p>
              </>
            }
          />
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <BannerPreview desktopSrc={previewOf("desktop")} mobileSrc={previewOf("mobile")} />
          <BannerReadiness items={readiness} />
          <WidgetCard title={t("banners.note.title")}>
            <p className="m-0 text-xs text-slate-500">{t("banners.note.text")}</p>
          </WidgetCard>
        </div>
      </Form>
    </>
  );
}
