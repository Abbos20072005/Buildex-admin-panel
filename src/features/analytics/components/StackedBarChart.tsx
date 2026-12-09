import { useState } from "react";
import { ChartTooltip, pointTitle } from "@/features/dashboard";
import { formatNumber } from "@/shared/lib/format";

export interface StackSegment {
  key: string;
  label: string;
  /** Tailwind `fill-*` class */
  fillClass: string;
  /** one value per label, from the bottom of the bar up */
  values: number[];
}

interface Props {
  /** `YYYY-MM-DD`, one bar each */
  dates: string[];
  segments: StackSegment[];
  totalLabel: string;
  height?: number;
  width?: number;
}

const PAD = { top: 12, right: 8, bottom: 26, left: 40 };

/** One stacked bar per day: the segments add up to the number of questions of the day. */
export function StackedBarChart({
  dates,
  segments,
  totalLabel,
  height = 240,
  width = 1040,
}: Props) {
  const [active, setActive] = useState<number | null>(null);
  const totals = dates.map((_, i) => segments.reduce((sum, s) => sum + s.values[i], 0));
  // a whole number on every grid line: the top is a multiple of 4
  const max = Math.ceil(Math.max(4, ...totals) / 4) * 4;
  const innerW = width - PAD.left - PAD.right;
  const innerH = height - PAD.top - PAD.bottom;
  const slot = innerW / Math.max(dates.length, 1);
  const barW = Math.max(1, Math.min(slot * 0.7, 40));
  const centre = (index: number) => PAD.left + slot * index + slot / 2;
  const labelEvery = Math.max(1, Math.ceil(dates.length / 12));

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={totalLabel}
        onMouseLeave={() => setActive(null)}
      >
        {[0, 1, 2, 3, 4].map((i) => {
          const value = (max / 4) * i;
          const y = PAD.top + innerH - (value / max) * innerH;
          return (
            <g key={i}>
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={y}
                y2={y}
                className="stroke-slate-200"
                strokeWidth={1}
              />
              <text
                x={PAD.left - 6}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px]"
              >
                {formatNumber(value)}
              </text>
            </g>
          );
        })}

        {dates.map((date, index) => {
          let top = PAD.top + innerH;
          return (
            <g key={date} onMouseEnter={() => setActive(index)}>
              {/* a wide invisible column: the hover works on an empty day too */}
              <rect
                x={PAD.left + slot * index}
                y={PAD.top}
                width={slot}
                height={innerH + PAD.bottom}
                fill="transparent"
              />
              {segments.map((segment) => {
                const h = (segment.values[index] / max) * innerH;
                top -= h;
                return h > 0 ? (
                  <rect
                    key={segment.key}
                    x={centre(index) - barW / 2}
                    y={top}
                    width={barW}
                    height={h}
                    className={segment.fillClass}
                    opacity={active === null || active === index ? 1 : 0.6}
                  />
                ) : null;
              })}
              {index % labelEvery === 0 && (
                <text
                  x={centre(index)}
                  y={height - 8}
                  textAnchor="middle"
                  className="fill-slate-400 text-[10px]"
                >
                  {date.slice(8, 10)}.{date.slice(5, 7)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {active !== null && (
        <div
          className="pointer-events-none absolute top-0 z-10 rounded-lg bg-slate-900 px-3 py-2 text-xs whitespace-nowrap text-white shadow-lg dark:text-slate-50"
          style={{
            left: `${(centre(active) / width) * 100}%`,
            transform: `translateX(${active > dates.length / 2 ? "calc(-100% - 12px)" : "12px"})`,
          }}
        >
          <ChartTooltip
            title={pointTitle(dates[active], "day")}
            rows={[
              [totalLabel, formatNumber(totals[active])],
              ...segments.map((s): [string, string] => [s.label, formatNumber(s.values[active])]),
            ]}
          />
        </div>
      )}
      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
        {segments.map((segment) => (
          <span key={segment.key} className="flex items-center gap-1.5">
            <svg width="10" height="10" aria-hidden>
              <rect width="10" height="10" rx="2" className={segment.fillClass} />
            </svg>
            {segment.label}
          </span>
        ))}
      </div>
    </div>
  );
}
