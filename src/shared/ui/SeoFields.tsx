import { Form, Input, Segmented } from "antd";
import { useState } from "react";
import { LANGUAGES, type LanguageCode } from "@/shared/i18n";

/** over these lengths the search engines cut the text */
const META_TITLE_LIMIT = 60;
const META_DESCRIPTION_LIMIT = 155;

/** Text input with a "length / recommended limit" counter above it. */
function CountedInput({
  value = "",
  onChange,
  limit,
  multiline,
}: {
  value?: string;
  onChange?: (value: string) => void;
  limit: number;
  multiline?: boolean;
}) {
  return (
    <div className="relative">
      {multiline ? (
        <Input.TextArea
          value={value}
          maxLength={255}
          autoSize={{ minRows: 3, maxRows: 6 }}
          onChange={(event) => onChange?.(event.target.value)}
        />
      ) : (
        <Input value={value} maxLength={255} onChange={(event) => onChange?.(event.target.value)} />
      )}
      <div className="absolute -top-6 right-0 text-xs">
        <span className={value.length > limit ? "text-red-600" : "text-slate-400"}>
          {value.length} / {limit}
        </span>
      </div>
    </div>
  );
}

/**
 * The SEO title and meta description of a page, for both languages (form fields `metaTitle` and
 * `metaDescription`). Empty fields: the site writes them by its own template. Without `lang` the
 * block has its own title and language switcher.
 */
export function SeoFields({ lang }: { lang?: LanguageCode }) {
  const [own, setOwn] = useState<LanguageCode>("uz");
  const shown = lang ?? own;

  return (
    <>
      {!lang && (
        <div className="mb-3 flex items-center justify-between">
          <span className="font-semibold">SEO</span>
          <Segmented
            value={own}
            onChange={setOwn}
            options={LANGUAGES.map((language) => ({ value: language.code, label: language.short }))}
          />
        </div>
      )}
      {/* the fields of both languages stay in the form, only the picked ones are shown */}
      <Form.Item
        key={`title-${shown}`}
        name={["metaTitle", shown]}
        label="Meta title"
        className="mt-7"
      >
        <CountedInput limit={META_TITLE_LIMIT} />
      </Form.Item>
      <Form.Item
        key={`description-${shown}`}
        name={["metaDescription", shown]}
        label="Meta description"
        className="mt-7"
      >
        <CountedInput limit={META_DESCRIPTION_LIMIT} multiline />
      </Form.Item>
    </>
  );
}
