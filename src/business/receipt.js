import i18n, { currentLanguage } from "../i18n";
import { money, dateTime, label } from "../lib/format";

/** Opens a small printable receipt for a payment, written in the language in use. */
export function printReceipt({ business, payment, debt }) {
  const t = (s) => i18n.t(s);
  const w = window.open("", "_blank", "width=420,height=640");
  if (!w) return;
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  w.document.write(`<!doctype html><html lang="${currentLanguage()}"><head><title>${esc(t("Receipt"))} ${esc(payment.receiptNumber)}</title>
  <style>body{font-family:Arial,sans-serif;padding:24px;color:#111}h1{font-size:18px;margin:0}hr{border:0;border-top:1px dashed #999;margin:14px 0}
  .row{display:flex;justify-content:space-between;margin:6px 0;font-size:14px}.big{font-size:20px;font-weight:bold}</style></head><body>
  <h1>${esc(business)}</h1><div style="color:#666;font-size:13px">${esc(payment.amount < 0 ? t("Payment reversal") : t("Payment receipt"))}</div><hr>
  <div class="row"><span>${esc(t("Receipt"))}</span><b>${esc(payment.receiptNumber)}</b></div>
  <div class="row"><span>${esc(t("Date"))}</span><span>${esc(dateTime(payment.at))}</span></div>
  <div class="row"><span>${esc(t("Customer"))}</span><span>${esc(debt.customerName)}</span></div>
  <div class="row"><span>${esc(t("Method"))}</span><span>${esc(label(payment.method))}</span></div>
  <hr><div class="row big"><span>${esc(t("Amount"))}</span><span>${esc(money(payment.amount))}</span></div>
  <div class="row"><span>${esc(t("Still owed on this debt"))}</span><span>${esc(money(debt.outstanding))}</span></div>
  <hr><div class="row"><span>${esc(t("Received by"))}</span><span>${esc(payment.byName)}</span></div>
  <script>window.onload=()=>window.print()</script></body></html>`);
  w.document.close();
}
