import { useEffect, useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Toast } from "@base-ui/react/toast";
import { useI18n } from "../i18n/context.js";
import { CheckIcon, CopyIcon, DownloadIcon } from "./icons.jsx";

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Couldn't create QR image"))), "image/png");
  });
}

// QR code for `value` with copy and download buttons.
export default function QrPanel({ value, fileName = "tinyr-qr.png", layout = "stacked", heading, hint }) {
  const { t } = useI18n();
  const toast = Toast.useToastManager();
  const canvasRef = useRef(null);
  const timerRef = useRef(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  async function copyQR() {
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": canvasToBlob(canvasRef.current) })]);
      setCopied(true);
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 2000);
      toast.add({ title: t("qrCopied") });
    } catch {
      toast.add({ title: t("qrCopyFailed"), description: t("qrCopyFailedHint"), type: "error" });
    }
  }

  async function downloadQR() {
    try {
      const href = URL.createObjectURL(await canvasToBlob(canvasRef.current));
      const link = document.createElement("a");
      link.href = href;
      link.download = fileName;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
      toast.add({ title: t("qrDownloaded") });
    } catch {
      toast.add({ title: t("qrDownloadFailed"), description: t("tryAgain"), type: "error" });
    }
  }

  const isHorizontal = layout === "horizontal";

  const qrFrame = (
    <div className="shrink-0 rounded-xl border border-line bg-white p-2 shadow-xs">
      {/* Always dark-on-white so phones can scan it in dark mode too. */}
      <QRCodeCanvas
        ref={canvasRef}
        value={value}
        size={240}
        marginSize={2}
        bgColor="#ffffff"
        fgColor="#000000"
        title={t("qrTitle", { url: value })}
        style={isHorizontal ? { width: 112, height: 112 } : { width: 192, height: 192 }}
        className="block rounded-md"
      />
    </div>
  );

  const actions = (
    <div className={`flex flex-wrap gap-2 ${isHorizontal ? "" : "justify-center"}`}>
      <button type="button" onClick={copyQR} className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-sm">
        {copied ? <CheckIcon className="h-4 w-4 text-success" /> : <CopyIcon className="h-4 w-4 text-ink-3" />}
        <span>{copied ? t("copied") : t("copyQr")}</span>
      </button>
      <button type="button" onClick={downloadQR} className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-sm">
        <DownloadIcon className="h-4 w-4 text-ink-3" />
        <span>{t("downloadPng")}</span>
      </button>
    </div>
  );

  if (isHorizontal) {
    return (
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
        {qrFrame}
        <div className="flex min-w-0 flex-1 flex-col items-center text-center sm:items-start sm:text-left">
          {heading && <h3 className="text-sm font-semibold text-ink">{heading}</h3>}
          {hint && <p className="mt-1 text-xs text-ink-3">{hint}</p>}
          <div className="mt-3">{actions}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4">
      {qrFrame}
      {actions}
    </div>
  );
}
