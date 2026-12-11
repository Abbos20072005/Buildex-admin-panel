import { Form, Input } from "antd";
import { CONTENT_LANGS, isBlankHtml, type ContentLang } from "@/shared/lib/localized";
import { RichTextEditor } from "./RichTextEditor";

interface Props {
  /** form value is `{ uz, ru, en }` under this name */
  name: string;
  label: string;
  /** the language tab that is open — the other fields stay in the form, but hidden */
  lang: ContentLang;
  kind?: "text" | "rich";
  maxLength?: number;
  /** shown when the Russian (required) value is empty */
  requiredMessage: string;
  /** no language is required (a field the backend can fill itself or leave empty) */
  optional?: boolean;
  /** only these languages have a field (the rest of the API has no such field) */
  langs?: readonly ContentLang[];
  /** a hint under the field */
  extra?: string;
}

/** One translated field: three form items (uz / ru / en), only the active language is visible. */
export function LocalizedField({
  name,
  label,
  lang,
  kind = "text",
  maxLength,
  requiredMessage,
  optional = false,
  langs = CONTENT_LANGS,
  extra,
}: Props) {
  return (
    <>
      {langs.map((code) => (
        <Form.Item
          key={code}
          name={[name, code]}
          hidden={code !== lang}
          extra={code === lang ? extra : undefined}
          label={
            <>
              {label} {code === "ru" && !optional && <span className="text-red-600">*</span>}
            </>
          }
          rules={
            code === "ru" && !optional
              ? [
                  {
                    validator: (_, value: string | undefined) =>
                      (kind === "rich" ? isBlankHtml(value) : !value?.trim())
                        ? Promise.reject(new Error(requiredMessage))
                        : Promise.resolve(),
                  },
                ]
              : []
          }
        >
          {kind === "rich" ? (
            <RichTextEditor minHeight={180} />
          ) : (
            <Input maxLength={maxLength} showCount={!!maxLength} />
          )}
        </Form.Item>
      ))}
    </>
  );
}
