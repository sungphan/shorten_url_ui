import { useEffect, useState } from "react";
import { Switch } from "@base-ui/react/switch";
import url from "../../../api/url";
import { useI18n } from "../../i18n/context.js";
import { fromLocalInput, toLocalInput } from "../../lib/datetime.js";
import Modal from "../Modal.jsx";

// Edits destination, short code and expiry. Sends only the fields that changed.
export default function EditLinkDialog({ link, open, onOpenChange, onSaved }) {
  const { t, apiError } = useI18n();
  const [dest, setDest] = useState("");
  const [code, setCode] = useState("");
  const [expiry, setExpiry] = useState("");
  const [never, setNever] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !link) return;
    setDest(link.long_url);
    setCode(link.short_code);
    setExpiry(link.expires_at ? toLocalInput(link.expires_at) : "");
    setNever(!link.expires_at);
    setError("");
  }, [open, link]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!link || saving) return;
    const changes = {};
    if (dest.trim() !== link.long_url) changes.url = dest.trim();
    if (code !== link.short_code) changes.alias = code;
    const nextExpiry = never ? null : fromLocalInput(expiry);
    const prevExpiry = link.expires_at ? new Date(link.expires_at).toISOString() : null;
    if (!never && !nextExpiry) {
      setError(t("expiryHint"));
      return;
    }
    if (nextExpiry !== prevExpiry && !(nextExpiry && prevExpiry && toLocalInput(nextExpiry) === toLocalInput(prevExpiry))) {
      changes.expires_at = nextExpiry;
    }
    if (Object.keys(changes).length === 0) {
      onOpenChange(false);
      return;
    }

    setSaving(true);
    setError("");
    try {
      const { data } = await url.updateLink(link.short_code, changes);
      onSaved(link, data.link);
      onOpenChange(false);
    } catch (err) {
      setError(apiError(err, "updateFailed"));
    } finally {
      setSaving(false);
    }
  }

  const origin = link?.short_url ? link.short_url.slice(0, link.short_url.length - link.short_code.length) : "";

  return (
    <Modal open={open} onOpenChange={(next) => !saving && onOpenChange(next)} title={t("editTitle")} description={link?.short_url}>
      <form onSubmit={handleSubmit} className="grid gap-4 text-sm">
        <div>
          <label htmlFor="edit-dest" className="font-medium">{t("destinationLabel")}</label>
          <input id="edit-dest" className="field mt-1 py-2.5" value={dest} onChange={(e) => setDest(e.target.value)} inputMode="url" spellCheck={false} maxLength={2048} required />
        </div>
        <div>
          <label htmlFor="edit-code" className="font-medium text-ink-2">{t("shortCodeLabel")}</label>
          <div className="mt-1.5 flex items-stretch overflow-hidden rounded-xl border border-field bg-surface shadow-2xs transition-colors focus-within:border-brand focus-within:ring-3 focus-within:ring-brand/15">
            <span className="flex items-center border-r border-line bg-surface-2 px-3 text-ink-3 select-none" aria-hidden="true">{origin.replace(/^https?:\/\//, "")}</span>
            <input
              id="edit-code"
              className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-base text-ink outline-none"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32))}
              autoCapitalize="none"
              spellCheck={false}
              minLength={3}
              maxLength={32}
              required
              aria-describedby="edit-code-hint"
            />
          </div>
          <p id="edit-code-hint" className="mt-1.5 text-xs text-ink-3">{t("aliasHint", { example: `${origin.replace(/^https?:\/\//, "")}${code}` })}</p>
        </div>
        <fieldset>
          <legend className="font-medium text-ink-2">{t("expiryLabel")}</legend>
          <label className="mt-2.5 inline-flex cursor-pointer items-center gap-3 text-ink select-none">
            <Switch.Root
              checked={never}
              onCheckedChange={setNever}
              className="relative flex h-6 w-11 shrink-0 items-center rounded-full bg-line-strong/80 p-0.5 transition-colors data-checked:bg-brand"
            >
              <Switch.Thumb className="h-5 w-5 rounded-full bg-white shadow-xs transition-transform duration-150 ease-out data-checked:translate-x-5" />
            </Switch.Root>
            <span>{t("noExpiry")}</span>
          </label>
          {!never && (
            <input
              type="datetime-local"
              aria-label={t("expiryLabel")}
              className="field mt-2 py-2.5"
              value={expiry}
              min={link?.expires_at && expiry === toLocalInput(link.expires_at) ? undefined : toLocalInput(new Date(Date.now() + 60_000))}
              onChange={(e) => setExpiry(e.target.value)}
              required
            />
          )}
        </fieldset>
        {error && <p role="alert" className="rounded-xl border border-danger-line bg-danger-soft px-3.5 py-2.5 text-sm text-danger">{error}</p>}
        <div className="mt-1 flex justify-end gap-2 border-t border-line pt-4">
          <button type="button" className="btn-secondary py-2 text-sm" onClick={() => onOpenChange(false)} disabled={saving}>
            {t("cancel")}
          </button>
          <button type="submit" className="btn-primary py-2 text-sm" disabled={saving}>
            {saving ? t("saving") : t("save")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
