import { useEffect, useState } from "react";
import { Tabs } from "@base-ui/react/tabs";
import url from "../../../api/url";
import { useI18n } from "../../i18n/context.js";
import Modal from "../Modal.jsx";
import ClickChart from "./ClickChart.jsx";

const RANGES = [7, 30, 90];

export default function StatsDialog({ link, open, onOpenChange }) {
  const { t, apiError, formatNumber } = useI18n();
  const [days, setDays] = useState(30);
  const [state, setState] = useState({ data: null, error: "" });

  useEffect(() => {
    if (!open || !link) return;
    let cancelled = false;
    setState({ data: null, error: "" });
    url
      .getStats(link, days)
      .then(({ data }) => !cancelled && setState({ data, days, error: "" }))
      .catch((err) => !cancelled && setState({ data: null, error: apiError(err, "statsLoadFailed") }));
    return () => {
      cancelled = true;
    };
  }, [open, link, days, apiError]);

  const data = state.days === days && state.data?.link?.id === link?.id && state.data?.link?.short_code === link?.short_code ? state.data : null;

  return (
    <Modal open={open} onOpenChange={onOpenChange} title={t("statsTitle")} description={link?.short_url} wide>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-2/50 p-4">
        <div>
          <p className="text-3xl font-bold tracking-tight tabular-nums text-ink">{data ? formatNumber(data.period_total) : "—"}</p>
          <p className="mt-0.5 text-xs text-ink-3">
            {t("statsPeriod", { days })} · {t("statsTotal", { total: formatNumber(data?.link?.click_count ?? link?.click_count ?? 0) })}
          </p>
        </div>
        <Tabs.Root value={days} onValueChange={(next) => next && setDays(next)}>
          <Tabs.List
            aria-label={t("statsPeriod", { days: "" }).trim()}
            className="relative flex rounded-full border border-line bg-surface p-1 shadow-2xs"
          >
            <Tabs.Indicator className="absolute top-1 left-0 h-[calc(100%-0.5rem)] w-(--active-tab-width) translate-x-(--active-tab-left) rounded-full bg-brand shadow-xs transition-[transform,width] duration-200 ease-out" />
            {RANGES.map((n) => (
              <Tabs.Tab
                key={n}
                value={n}
                className="relative z-10 rounded-full px-3 py-1 text-xs font-medium text-ink-2 transition-colors hover:text-ink data-selected:text-white"
              >
                {n}d
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </Tabs.Root>
      </div>

      <div className="mt-5" aria-busy={!data && !state.error}>
        {state.error ? (
          <p role="alert" className="text-sm text-danger">{state.error}</p>
        ) : data ? (
          <>
            <ClickChart days={data.days} />
            {data.period_total === 0 && <p className="mt-3 text-sm text-ink-3">{t("statsEmpty")}</p>}
          </>
        ) : (
          <div className="h-[184px] animate-pulse rounded-lg bg-surface-2 motion-reduce:animate-none" />
        )}
      </div>
    </Modal>
  );
}
