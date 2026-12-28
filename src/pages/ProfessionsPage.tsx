import { App, Button, Form, Input, Select, Switch, Table, Tag } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { categoriesApi } from "@/features/categories";
import { MoveButtons } from "@/features/faq";
import {
  useDeleteProfession,
  useProfessionsQuery,
  useReorderProfessions,
  useSaveProfession,
  type Profession,
  type ProfessionInput,
} from "@/features/professions";
import { getErrorMessage } from "@/shared/api";
import { EditorDrawer, ImageField } from "@/shared/ui";

/** The answers to «Siz kimsiz?»: names, icons, order and the categories shown first (BLD-793). */
export function ProfessionsPage() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { data = [], isPending, error } = useProfessionsQuery();
  const reorder = useReorderProfessions();
  const [selected, setSelected] = useState<Profession | "new" | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const fail = (e: unknown) => message.error(getErrorMessage(e));

  const move = (index: number, step: -1 | 1) => {
    const ids = data.map((item) => item.id);
    [ids[index], ids[index + step]] = [ids[index + step], ids[index]];
    reorder.mutate(ids, { onError: fail });
  };

  const drop = (targetId: number) => {
    if (dragging === null || dragging === targetId) return;
    const ids = data.map((item) => item.id);
    const to = ids.indexOf(targetId);
    ids.splice(ids.indexOf(dragging), 1);
    ids.splice(to, 0, dragging);
    reorder.mutate(ids, { onError: fail });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-bold">{t("nav.professions")}</h1>
        <Button type="primary" onClick={() => setSelected("new")}>
          {t("professions.add")}
        </Button>
      </div>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <Table<Profession>
          rowKey="id"
          size="middle"
          loading={isPending}
          dataSource={data}
          pagination={false}
          scroll={{ x: 640 }}
          onRow={(item) => ({
            className: "cursor-pointer",
            onClick: () => setSelected(item),
            // rows are dragged with the mouse, the arrows serve the keyboard and touch
            draggable: !reorder.isPending,
            onDragStart: () => setDragging(item.id),
            onDragOver: (event) => event.preventDefault(),
            onDrop: () => drop(item.id),
            onDragEnd: () => setDragging(null),
          })}
          columns={[
            {
              width: 90,
              render: (_, __, index) => (
                <MoveButtons
                  index={index}
                  count={data.length}
                  disabled={reorder.isPending}
                  onMove={(step) => move(index, step)}
                />
              ),
            },
            {
              width: 56,
              render: (_, item) =>
                item.icon && <img src={item.icon} alt="" className="size-8 object-contain" />,
            },
            { title: t("professions.name"), dataIndex: "name" },
            { title: t("professions.code"), dataIndex: "code" },
            {
              title: t("professions.categories"),
              render: (_, item) => item.categories.map((c) => c.name).join(", "),
            },
            { title: t("professions.customers"), dataIndex: "customers_count" },
            {
              render: (_, item) => !item.is_active && <Tag>{t("professions.inactive")}</Tag>,
            },
          ]}
        />
        {error && <p className="p-3 text-sm text-red-600">{getErrorMessage(error)}</p>}
      </div>
      {selected && (
        <ProfessionDrawer
          item={selected === "new" ? null : selected}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}

function ProfessionDrawer({ item, onClose }: { item: Profession | null; onClose: () => void }) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [form] = Form.useForm<ProfessionInput>();
  const [icon, setIcon] = useState<File>();
  const save = useSaveProfession();
  const remove = useDeleteProfession();
  const categories = useQuery({
    queryKey: ["categories", "level-one"],
    queryFn: () => categoriesApi.list({ level: 1 }),
  });
  const done = {
    onSuccess: onClose,
    onError: (e: unknown) => message.error(getErrorMessage(e)),
  };

  return (
    <EditorDrawer
      title={item?.name ?? t("professions.add")}
      onClose={onClose}
      onSave={() => form.submit()}
      saving={save.isPending}
      // the PRO profession is the account type itself: it is never deleted
      onDelete={item && item.code !== "prorab" ? () => remove.mutate(item.id, done) : undefined}
      deleting={remove.isPending}
      deleteConfirm={t("professions.deleteConfirm")}
    >
      <Form<ProfessionInput>
        form={form}
        layout="vertical"
        initialValues={
          item
            ? {
                name_uz: item.name_uz,
                name_ru: item.name_ru,
                is_active: item.is_active,
                categories: item.categories.map((c) => c.id),
              }
            : { is_active: true, categories: [] }
        }
        onFinish={(input) => save.mutate({ id: item?.id ?? null, input, icon }, done)}
      >
        {!item && (
          <Form.Item
            name="code"
            label={t("professions.code")}
            extra={t("professions.codeHint")}
            rules={[{ required: true, pattern: /^[a-z0-9_-]+$/ }]}
          >
            <Input />
          </Form.Item>
        )}
        <Form.Item name="name_uz" label={t("professions.nameUz")} rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item name="name_ru" label={t("professions.nameRu")} rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item label={t("professions.icon")}>
          <ImageField url={item?.icon ?? null} file={icon} onPick={setIcon} />
        </Form.Item>
        <Form.Item
          name="categories"
          label={t("professions.categories")}
          extra={t("professions.categoriesHint")}
        >
          <Select
            mode="multiple"
            optionFilterProp="label"
            loading={categories.isPending}
            options={categories.data?.items.map((c) => ({ value: c.id, label: c.name }))}
          />
        </Form.Item>
        <Form.Item name="is_active" label={t("professions.active")} valuePropName="checked">
          <Switch />
        </Form.Item>
      </Form>
    </EditorDrawer>
  );
}
