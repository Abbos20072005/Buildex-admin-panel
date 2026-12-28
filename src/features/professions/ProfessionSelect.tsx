import { Select } from "antd";
import { useTranslation } from "react-i18next";
import { useProfessionsQuery } from "./api";

interface Props {
  value?: number[];
  onChange?: (ids: number[]) => void;
}

/** «Which professions» of a banner or a block; nothing chosen = everyone. */
export function ProfessionSelect({ value, onChange }: Props) {
  const { t } = useTranslation();
  const { data, isPending } = useProfessionsQuery();

  return (
    <Select
      mode="multiple"
      allowClear
      className="w-full"
      loading={isPending}
      placeholder={t("professions.everyone")}
      optionFilterProp="label"
      value={value}
      onChange={onChange}
      options={data?.map((item) => ({ value: item.id, label: item.name }))}
    />
  );
}
