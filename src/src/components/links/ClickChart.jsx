import { useId, useRef, useState } from "react";
import { useI18n } from "../../i18n/context.js";
import { gsap, useGSAP, withMotion } from "../../lib/motion.js";

const HEIGHT = 160;

function niceMax(n) {
  if (n <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(n));
  return Math.ceil(n / step) * step;
}

// Daily clicks as columns: one series, so no legend; hover shows the day's
// count, and the same numbers are available as a table.
export default function ClickChart({ days }) {
  const { t, formatDate, formatNumber } = useI18n();
  const [hover, setHover] = useState(null);
  const [asTable, setAsTable] = useState(false);
  const chartRef = useRef(null);
  const tableId = useId();
  const max = niceMax(Math.max(0, ...days.map((d) => d.clicks)));
  const dayLabel = (d) => formatDate(`${d.date}T00:00:00`);
  const ticks = [0, Math.floor((days.length - 1) / 2), days.length - 1];
  const barSignature = `${asTable}-${days.map((d) => `${d.date}:${d.clicks}`).join(",")}`;

  useGSAP(
    () => {
      if (asTable) return;
      return withMotion(() => {
        const bars = chartRef.current?.querySelectorAll("[data-bar]");
        if (!bars?.length) return;
        gsap.from(bars, {
          scaleY: 0,
          transformOrigin: "bottom",
          duration: 0.4,
          stagger: { amount: 0.22, from: "start" },
          ease: "power2.out",
          clearProps: "transform",
        });
      }, chartRef);
    },
    { scope: chartRef, dependencies: [barSignature] },
  );

  return (
    <div>
      <div className="mb-2 flex justify-end">
        <button type="button" className="link text-sm" aria-expanded={asTable} aria-controls={tableId} onClick={() => setAsTable((v) => !v)}>
          {asTable ? t("viewAsChart") : t("viewAsTable")}
        </button>
      </div>

      {asTable ? (
        <div id={tableId} className="max-h-64 overflow-y-auto rounded-lg border border-line">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-surface-2 text-left text-ink-2">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">{t("dateCol")}</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">{t("clicksCol")}</th>
              </tr>
            </thead>
            <tbody>
              {[...days].reverse().map((d) => (
                <tr key={d.date} className="border-t border-line">
                  <td className="px-3 py-1.5">{dayLabel(d)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{formatNumber(d.clicks)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <figure ref={chartRef} aria-label={t("statsTitle")} className="relative">
          <div className="flex gap-2">
            {/* Y axis: just the top value and zero, recessive. */}
            <div className="flex flex-col justify-between text-right text-xs text-ink-3 tabular-nums" style={{ height: HEIGHT }} aria-hidden="true">
              <span className="-translate-y-1/2">{formatNumber(max)}</span>
              <span className="translate-y-1/2">0</span>
            </div>
            <div className="relative flex-1">
              <div className="absolute inset-x-0 top-0 border-t border-dashed border-line" aria-hidden="true" />
              <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-line/60" aria-hidden="true" />
              <div
                className="relative flex items-end gap-[3px] border-b border-line-strong"
                style={{ height: HEIGHT }}
                onMouseLeave={() => setHover(null)}
              >
                {days.map((d, i) => (
                  <div
                    key={d.date}
                    className={`flex h-full flex-1 items-end rounded-t-md transition-colors ${hover === i ? "bg-surface-2/80" : ""}`}
                    onMouseEnter={() => setHover(i)}
                    aria-hidden="true"
                  >
                    {d.clicks > 0 && (
                      <div
                        data-bar
                        className={`w-full rounded-t-md transition-colors ${hover === i ? "bg-brand" : "bg-chart/90"}`}
                        style={{ height: `${(d.clicks / max) * 100}%` }}
                      />
                    )}
                  </div>
                ))}
              </div>
              {hover !== null && (
                <div
                  role="tooltip"
                  className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs whitespace-nowrap text-white shadow-lg dark:bg-surface-2 dark:text-ink dark:ring-1 dark:ring-line"
                  style={{ left: `${((hover + 0.5) / days.length) * 100}%` }}
                >
                  <span className="font-semibold tabular-nums">{t("clicks", { count: days[hover].clicks })}</span>
                  <span className="ml-1.5 opacity-75">{dayLabel(days[hover])}</span>
                </div>
              )}
              <div className="relative mt-1 h-4 text-xs text-ink-3" aria-hidden="true">
                {ticks.map((i, n) => (
                  <span
                    key={i}
                    className={`absolute whitespace-nowrap ${n === 0 ? "left-0" : n === 2 ? "right-0" : "-translate-x-1/2"}`}
                    style={n === 1 ? { left: `${((i + 0.5) / days.length) * 100}%` } : undefined}
                  >
                    {dayLabel(days[i])}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </figure>
      )}
    </div>
  );
}
