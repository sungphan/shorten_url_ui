import { useI18n } from "../../i18n/context.js";
import Modal from "../Modal.jsx";
import QrPanel from "../QrPanel.jsx";

export default function QrDialog({ link, open, onOpenChange }) {
  const { t } = useI18n();
  return (
    <Modal open={open} onOpenChange={onOpenChange} title={t("qrCode")} description={link?.short_url}>
      {link && <QrPanel value={link.short_url} fileName={`tinyr-${link.short_code}.png`} />}
    </Modal>
  );
}
