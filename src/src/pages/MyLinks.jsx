import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigationType, useSearchParams } from "react-router-dom";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Select } from "@base-ui/react/select";
import { Toast } from "@base-ui/react/toast";
import { Tooltip } from "@base-ui/react/tooltip";
import { AuthContext } from "../../context/AuthContext.js";
import url from "../../api/url";
import Navbar from "../components/Navbar";
import EditLinkDialog from "../components/links/EditLinkDialog.jsx";
import QrDialog from "../components/links/QrDialog.jsx";
import StatsDialog from "../components/links/StatsDialog.jsx";
import {
  AlertCircleIcon,
  ChartIcon,
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  CopyIcon,
  LinkIcon,
  PencilIcon,
  PlusIcon,
  QrIcon,
  SearchIcon,
  TrashIcon,
} from "../components/icons.jsx";
import { useI18n } from "../i18n/context.js";
import { gsap, prefersReducedMotion, useGSAP, withMotion } from "../lib/motion.js";
import { usePageTitle } from "../lib/usePageTitle.js";

const PAGE_SIZE = 20;
const SORTS = ["newest", "oldest", "clicks"];

function IconButton({ label, onClick, danger = false, active = false, children }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={<button type="button" />}
        onClick={onClick}
        aria-label={label}
        className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-all active:scale-95 sm:h-9 sm:w-9 ${
          danger
            ? "border-transparent text-ink-3 hover:border-danger-line hover:bg-danger-soft hover:text-danger"
            : active
              ? "border-emerald-500/30 bg-emerald-500/10 text-success"
              : "border-line bg-surface text-ink-2 hover:border-line-strong hover:bg-surface-2 hover:text-ink"
        }`}
      >
        {children}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner sideOffset={6} className="z-50">
          <Tooltip.Popup className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-medium text-white shadow-md transition-opacity duration-100 data-starting-style:opacity-0 data-ending-style:opacity-0 data-instant:transition-none dark:bg-surface-2 dark:text-ink dark:ring-1 dark:ring-line">
            {label}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

function SkeletonRows() {
  return (
    <ul className="mt-5 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-xs" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <li key={i} className="flex items-center justify-between gap-4 p-4 sm:p-5">
          <div className="flex-1 space-y-2.5 motion-safe:animate-pulse">
            <div className="h-4 w-48 rounded-md bg-surface-2" />
            <div className="h-3 w-3/4 rounded-md bg-surface-2" />
            <div className="h-3 w-36 rounded-md bg-surface-2" />
          </div>
          <div className="hidden gap-2 sm:flex motion-safe:animate-pulse">
            {[0, 1, 2, 3].map((j) => (
              <div key={j} className="h-9 w-9 rounded-xl bg-surface-2" />
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function MyLinks() {
  const { accountId } = useContext(AuthContext);
  return <MyLinksForAccount key={accountId} />;
}

function MyLinksForAccount() {
  const { isLogined } = useContext(AuthContext);
  const { home, t, apiError, formatDate, formatDateTime } = useI18n();
  const toast = Toast.useToastManager();
  usePageTitle(t("myLinks"));

  // Search, sort and page live in the URL, so reload and Back keep them.
  const [params, setParams] = useSearchParams();
  const search = (params.get("q") ?? "").trim();
  const sort = SORTS.includes(params.get("sort")) ? params.get("sort") : "newest";
  const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);
  const [query, setQuery] = useState(search);
  const navigationType = useNavigationType();

  const [data, setData] = useState(null); // { links, total }
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const listRef = useRef(null);
  const requestRef = useRef(null);
  const [clock, setClock] = useState(Date.now);

  useEffect(() => {
    let next = Infinity;
    for (const link of data?.links ?? []) {
      const expiry = Date.parse(link.expires_at);
      if (!link.expired && expiry > clock) next = Math.min(next, expiry);
    }
    if (!Number.isFinite(next)) return;
    const timer = setTimeout(() => setClock(Date.now()), Math.min(next - Date.now(), 2147483647));
    return () => clearTimeout(timer);
  }, [data, clock]);

  // One dialog at a time: { kind: "edit" | "stats" | "qr" | "delete", link }.
  // `dialog` stays set while it animates closed, so `open` is separate.
  const [dialog, setDialog] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copiedCode, setCopiedCode] = useState(null);
  const copyTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const updateParams = useCallback(
    (changes) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          for (const [key, value] of Object.entries(changes)) {
            const isDefault = value === "" || (key === "sort" && value === "newest") || (key === "page" && value === 1);
            if (isDefault) next.delete(key);
            else next.set(key, String(value));
          }
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  useEffect(() => {
    if (navigationType === "POP") setQuery(search);
  }, [navigationType, search]);

  // Debounce typing into the search box.
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed === search) return;
    const timer = setTimeout(() => updateParams({ q: trimmed, page: 1 }), 300);
    return () => clearTimeout(timer);
  }, [query, search, updateParams]);

  const load = useCallback(async () => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    const { signal } = controller;
    setLoading(true);
    setError("");
    try {
      const { data: body } = await url.getMyLinks({ q: search || undefined, sort, page, page_size: PAGE_SIZE, signal });
      if (signal.aborted) return;
      const links = Array.isArray(body?.links) ? body.links : [];
      const total = Number(body?.total) || 0;
      if (links.length === 0 && page > 1 && total > 0) {
        updateParams({ page: Math.ceil(total / PAGE_SIZE) }); // past the last page
        return;
      }
      setData({ links, total });
    } catch (err) {
      if (!signal.aborted) setError(apiError(err, "loadFailed"));
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [search, sort, page, apiError, updateParams]);

  useEffect(() => {
    const requests = requestRef;
    if (isLogined) load();
    return () => { requests.current?.abort(); };
  }, [isLogined, load]);

  const listSignature = data?.links.map((l) => l.short_code).join(",") ?? "";

  const { contextSafe } = useGSAP(
    () => {
      if (!listSignature || !listRef.current) return;
      return withMotion(() => {
        gsap.from("[data-code]", {
          opacity: 0,
          y: 10,
          duration: 0.32,
          stagger: 0.035,
          ease: "power2.out",
          clearProps: "transform,opacity",
        });
      }, listRef);
    },
    { scope: listRef, dependencies: [listSignature] },
  );

  // Collapses the row, so the rows below slide up before the list reloads.
  const collapseRow = contextSafe((code) => {
    const row = listRef.current?.querySelector(`[data-code="${CSS.escape(code)}"]`);
    if (!row || prefersReducedMotion()) return Promise.resolve();
    return new Promise((resolve) => {
      gsap.to(row, { autoAlpha: 0, height: 0, paddingTop: 0, paddingBottom: 0, duration: 0.3, ease: "power2.inOut", onComplete: resolve });
    });
  });

  if (!isLogined) return <Navigate to="/auth?mode=signin" replace />;

  function openDialog(kind, link) {
    setDialog({ kind, link });
    setDialogOpen(true);
  }

  async function copy(link) {
    try {
      await navigator.clipboard.writeText(link.short_url);
      setCopiedCode(link.short_code);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedCode(null), 2000);
      toast.add({ title: t("linkCopied"), description: link.short_url });
    } catch {
      toast.add({ title: t("copyFailed"), description: t("copyFailedHint"), type: "error" });
    }
  }

  function handleSaved(_before, after) {
    void load();
    toast.add({ title: t("linkUpdated"), description: after.short_url });
  }

  async function confirmDelete() {
    const link = dialog?.link;
    if (!link || deleting) return;
    setDeleting(true);
    try {
      await url.deleteLink(link);
      setDialogOpen(false);
      await collapseRow(link.short_code);
      toast.add({ title: t("linkDeleted"), description: link.short_url });
      await load();
    } catch (err) {
      setDialogOpen(false);
      toast.add({ title: t("deleteFailed"), description: apiError(err), type: "error" });
    } finally {
      setDeleting(false);
    }
  }

  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  const now = Date.now();
  const sortItems = {
    newest: t("sortNewest"),
    oldest: t("sortOldest"),
    clicks: t("sortClicks"),
  };

  return (
    <>
      <Navbar solid />
      <main id="main" className="min-h-dvh bg-page px-4 pt-24 pb-12 md:px-16 lg:px-24 xl:px-32">
        <div className="mx-auto max-w-4xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{t("myLinks")}</h1>
              {data && !error && <p className="mt-1 text-sm text-ink-3 tabular-nums">{t("linkCount", { count: data.total })}</p>}
            </div>
            <Link to={home} className="btn-primary gap-1.5 px-4 py-2.5 text-sm">
              <PlusIcon className="h-4 w-4" />
              <span>{t("shortenAUrl")}</span>
            </Link>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row" role="search">
            <div className="relative flex-1">
              <label htmlFor="link-search" className="sr-only">{t("searchLinks")}</label>
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-3" />
              <input
                id="link-search"
                type="search"
                className="field py-2.5 pl-10 text-sm"
                placeholder={t("searchPlaceholder")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoCapitalize="none"
                spellCheck={false}
              />
            </div>
            <div className="flex items-center gap-2">
              <span id="link-sort-label" className="shrink-0 text-sm font-medium text-ink-3">{t("sortBy")}</span>
              <Select.Root
                items={sortItems}
                value={sort}
                onValueChange={(value) => value && updateParams({ sort: value, page: 1 })}
              >
                <Select.Trigger
                  aria-labelledby="link-sort-label"
                  className="field inline-flex flex-1 items-center justify-between gap-2 py-2.5 pr-3 pl-3.5 text-sm sm:min-w-36 sm:flex-none"
                >
                  <Select.Value />
                  <Select.Icon className="text-ink-3">
                    <ChevronDownIcon className="h-4 w-4" />
                  </Select.Icon>
                </Select.Trigger>
                <Select.Portal>
                  <Select.Positioner sideOffset={6} align="end" className="z-50 outline-none">
                    <Select.Popup className="min-w-44 origin-(--transform-origin) rounded-2xl border border-line bg-surface p-1.5 shadow-xl outline-none transition-[opacity,scale] duration-150 ease-out data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0">
                      <Select.List>
                        {SORTS.map((value) => (
                          <Select.Item
                            key={value}
                            value={value}
                            className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink outline-none select-none transition-colors data-highlighted:bg-surface-2"
                          >
                            <span className="w-4 text-brand dark:text-link">
                              <Select.ItemIndicator>
                                <CheckIcon className="h-4 w-4" />
                              </Select.ItemIndicator>
                            </span>
                            <Select.ItemText>{sortItems[value]}</Select.ItemText>
                          </Select.Item>
                        ))}
                      </Select.List>
                    </Select.Popup>
                  </Select.Positioner>
                </Select.Portal>
              </Select.Root>
            </div>
          </div>

          {error ? (
            <div role="alert" className="mt-6 flex items-start gap-3 rounded-2xl border border-danger-line bg-danger-soft p-4 text-danger">
              <AlertCircleIcon className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-medium">{error}</p>
                <button type="button" onClick={load} className="mt-2 text-sm font-medium underline transition-colors hover:no-underline">
                  {t("tryAgain")}
                </button>
              </div>
            </div>
          ) : !data ? (
            <>
              <p role="status" className="sr-only">{t("loadingLinks")}</p>
              <SkeletonRows />
            </>
          ) : data.links.length === 0 ? (
            <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-line-strong bg-surface p-12 text-center shadow-2xs">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-2 text-ink-3">
                {search ? <SearchIcon className="h-5 w-5" /> : <LinkIcon className="h-5 w-5" />}
              </span>
              {search ? (
                <>
                  <p className="mt-4 max-w-sm break-words text-sm text-ink-2">{t("noResults", { query: search })}</p>
                  <button type="button" className="btn-secondary mt-4 px-4 py-2 text-sm" onClick={() => setQuery("")}>
                    {t("clearSearch")}
                  </button>
                </>
              ) : (
                <>
                  <p className="mt-4 text-sm text-ink-2">{t("noLinksYet")}</p>
                  <Link to={home} className="btn-primary mt-4 gap-1.5 px-5 py-2.5 text-sm">
                    <PlusIcon className="h-4 w-4" />
                    <span>{t("shortenFirst")}</span>
                  </Link>
                </>
              )}
            </div>
          ) : (
            <>
              <ul
                ref={listRef}
                aria-busy={loading}
                className={`mt-5 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-xs transition-opacity ${loading ? "opacity-60" : ""}`}
              >
                {data.links.map((link) => {
                  const expired = link.expired || (link.expires_at && new Date(link.expires_at).getTime() <= now);
                  const isCopied = copiedCode === link.short_code;
                  return (
                    <li
                      key={link.short_code}
                      data-code={link.short_code}
                      className="flex flex-col gap-3.5 overflow-hidden p-4 transition-colors hover:bg-surface-2/40 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={link.short_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`font-semibold break-all transition-colors hover:underline ${
                              expired ? "text-ink-3 line-through decoration-1" : "text-link hover:text-link-hover"
                            }`}
                          >
                            {link.short_url}
                          </a>
                          {expired ? (
                            <span className="rounded-full bg-danger-soft px-2 py-0.5 text-xs font-medium text-danger ring-1 ring-danger-line">
                              {t("expired")}
                            </span>
                          ) : (
                            link.expires_at && (
                              <span className="inline-flex items-center gap-1 text-xs text-ink-3">
                                <ClockIcon className="h-3.5 w-3.5" />
                                <span>{t("expiresBadge", { date: formatDateTime(link.expires_at) })}</span>
                              </span>
                            )
                          )}
                        </div>
                        <Tooltip.Root>
                          <Tooltip.Trigger
                            render={<a href={link.long_url} target="_blank" rel="noopener noreferrer" />}
                            className="mt-1 block truncate text-sm text-ink-3 transition-colors hover:text-ink"
                          >
                            {link.long_url}
                          </Tooltip.Trigger>
                          <Tooltip.Portal>
                            <Tooltip.Positioner sideOffset={6} align="start" className="z-50">
                              <Tooltip.Popup className="max-w-[min(32rem,calc(100vw-2rem))] origin-(--transform-origin) rounded-lg bg-slate-900 px-3 py-2 text-xs break-all text-white shadow-lg transition-[opacity,scale] duration-150 data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:opacity-0 data-instant:transition-none dark:bg-surface-2 dark:text-ink dark:ring-1 dark:ring-line">
                                {link.long_url}
                              </Tooltip.Popup>
                            </Tooltip.Positioner>
                          </Tooltip.Portal>
                        </Tooltip.Root>
                        <p className="mt-1.5 text-xs text-ink-3 tabular-nums">
                          <span className="font-medium text-ink-2">{t("clicks", { count: link.click_count })}</span>
                          {formatDate(link.created_at) && <> · {t("createdOn", { date: formatDate(link.created_at) })}</>}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <IconButton label={isCopied ? t("copied") : t("copy")} onClick={() => copy(link)} active={isCopied}>
                          {isCopied ? <CheckIcon className="h-4 w-4" /> : <CopyIcon className="h-4 w-4" />}
                        </IconButton>
                        <IconButton label={t("qrLabel", { url: link.short_url })} onClick={() => openDialog("qr", link)}>
                          <QrIcon className="h-4 w-4" />
                        </IconButton>
                        <IconButton label={t("statsLabel", { url: link.short_url })} onClick={() => openDialog("stats", link)}>
                          <ChartIcon className="h-4 w-4" />
                        </IconButton>
                        <IconButton label={t("editLabel", { url: link.short_url })} onClick={() => openDialog("edit", link)}>
                          <PencilIcon className="h-4 w-4" />
                        </IconButton>
                        <span className="mx-0.5 h-5 w-px bg-line" aria-hidden="true" />
                        <IconButton label={t("deleteLabel", { url: link.short_url })} onClick={() => openDialog("delete", link)} danger>
                          <TrashIcon className="h-4 w-4" />
                        </IconButton>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {pages > 1 && (
                <nav aria-label={t("pageOf", { page, pages })} className="mt-5 flex items-center justify-between gap-3">
                  <button type="button" className="btn-small" disabled={page <= 1 || loading} onClick={() => updateParams({ page: page - 1 })}>
                    ← {t("previous")}
                  </button>
                  <span className="text-sm font-medium text-ink-3 tabular-nums" aria-live="polite">{t("pageOf", { page, pages })}</span>
                  <button type="button" className="btn-small" disabled={page >= pages || loading} onClick={() => updateParams({ page: page + 1 })}>
                    {t("next")} →
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
      </main>

      <EditLinkDialog link={dialog?.link} open={dialogOpen && dialog?.kind === "edit"} onOpenChange={setDialogOpen} onSaved={handleSaved} />
      <StatsDialog link={dialog?.link} open={dialogOpen && dialog?.kind === "stats"} onOpenChange={setDialogOpen} />
      <QrDialog link={dialog?.link} open={dialogOpen && dialog?.kind === "qr"} onOpenChange={setDialogOpen} />

      <AlertDialog.Root open={dialogOpen && dialog?.kind === "delete"} onOpenChange={(open) => !deleting && setDialogOpen(open)}>
        <AlertDialog.Portal>
          <AlertDialog.Backdrop className="fixed inset-0 z-40 min-h-dvh bg-slate-950/50 backdrop-blur-[2px] transition-opacity duration-150 data-starting-style:opacity-0 data-ending-style:opacity-0" />
          <AlertDialog.Popup className="fixed top-1/2 left-1/2 z-50 w-96 max-w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-surface p-6 text-ink shadow-2xl ring-1 ring-line transition-[opacity,scale] duration-150 ease-out data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-danger-soft text-danger">
                <TrashIcon className="h-5 w-5" />
              </span>
              <div>
                <AlertDialog.Title className="text-lg font-semibold tracking-tight">{t("deleteTitle")}</AlertDialog.Title>
                <AlertDialog.Description className="mt-1.5 text-sm text-ink-3">
                  {(() => {
                    const [before, after] = t("deleteBody", { url: "\u0000" }).split("\u0000");
                    return (
                      <>
                        {before}
                        <span className="font-medium break-all text-ink">{dialog?.link?.short_url}</span>
                        {after}
                      </>
                    );
                  })()}
                </AlertDialog.Description>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <AlertDialog.Close disabled={deleting} className="btn-secondary py-2 text-sm">
                {t("cancel")}
              </AlertDialog.Close>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={deleting}
                className="inline-flex items-center justify-center rounded-full bg-danger px-4 py-2 text-sm font-medium text-white shadow-sm transition-all hover:bg-danger-hover active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 dark:text-slate-950"
              >
                {deleting ? t("deleting") : t("delete")}
              </button>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </>
  );
}
