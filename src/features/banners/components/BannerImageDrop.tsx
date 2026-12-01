import { ImageIcon } from "@/shared/icons";
import { Upload } from "antd";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { clsx } from "@/shared/lib/clsx";
import { useObjectUrl } from "@/shared/lib/useObjectUrl";

interface Props {
  label: ReactNode;
  /** the wide (desktop) area fills the row; the mobile (740×420) one has a fixed width */
  wide?: boolean;
  /** saved image */
  url: string | null;
  /** newly picked file, not saved yet */
  file: File | undefined;
  onPick: (file: File) => void;
}

/** A dashed area with the picture (or "Yuklash"); a click opens the file dialog. */
export function BannerImageDrop({ label, wide, url, file, onPick }: Props) {
  const { t } = useTranslation();
  const preview = useObjectUrl(file);

  const src = preview ?? url;
  // the ratio of the loaded picture; the site and the app crop a picture that is not 1920×600 / 740×420
  const [ratio, setRatio] = useState<number | null>(null);
  const expected = wide ? 1920 / 600 : 740 / 420;
  const wrongRatio = !!src && ratio !== null && Math.abs(ratio / expected - 1) > 0.05;

  return (
    <div className={wide ? "w-80 max-w-full min-w-0" : "w-[176px] shrink-0"}>
      <div className="mb-2 text-xs font-bold whitespace-nowrap text-slate-600">{label}</div>
      <Upload
        accept="image/jpeg,image/png,image/webp"
        showUploadList={false}
        beforeUpload={(picked) => {
          onPick(picked);
          return false; // sent with the form, not by <Upload>
        }}
        // antd wraps the trigger in inline elements — make them fill the area
        className="block w-full [&_.ant-upload]:block! [&_.ant-upload]:w-full!"
      >
        <button
          type="button"
          className={clsx(
            "relative grid h-[100px] cursor-pointer place-items-center overflow-hidden rounded-xl border border-dashed border-slate-300 p-0 text-center transition hover:border-brand",
            wide ? "w-full" : "w-[176px]",
            src ? "bg-slate-100" : "bg-surface-alt text-slate-500",
          )}
        >
          {src ? (
            // the whole picture is shown (not cropped), so a wrong ratio is visible
            <img
              src={src}
              alt=""
              className="absolute inset-0 size-full object-contain"
              onLoad={(event) =>
                setRatio(event.currentTarget.naturalWidth / event.currentTarget.naturalHeight)
              }
            />
          ) : (
            <span className="flex flex-col items-center gap-2 px-2">
              <ImageIcon className="text-base" />
              <span className="font-mono text-[11px] leading-tight break-all">
                {t("banners.upload")}
              </span>
            </span>
          )}
          {src && (
            <span className="absolute inset-x-0 bottom-0 bg-slate-900/60 py-1 text-[11px] font-bold text-white dark:text-slate-50">
              {t("common.changeImage")}
            </span>
          )}
        </button>
      </Upload>
      {wrongRatio && (
        <div className="mt-1 text-[11px] leading-tight text-amber-600">
          {t("banners.ratioWarning", { expected: wide ? "1920×600" : "740×420" })}
        </div>
      )}
    </div>
  );
}
