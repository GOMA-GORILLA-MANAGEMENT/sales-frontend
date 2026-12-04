import React, { useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Printer } from "lucide-react";
import { api } from "../lib/http";
import { toast } from "../utils/toast";
import { money, dateOnly, dateTime, label, METHODS, CURRENCY } from "../lib/format";
import { useAuth } from "../context/AuthContext";
import { PageHeader, Card, Stat, Table, Badge, Spinner, ErrorNote, Button, Modal, Field, Input, Select, Textarea, SectionTitle, useLoad } from "../components/ui/kit";
import { printReceipt } from "./receipt";

const DebtDetail = () => {
  const { t } = useTranslation();
  const { id } = useParams();
  const { user, can } = useAuth();
  const { data, error, loading, reload, setData } = useLoad(() => api.get(`/api/debts/${id}`), [id]);
  const [dialog, setDialog] = useState(null); // 'pay' | 'adjust' | {reverse: payment}
  const [busy, setBusy] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("CASH");
  const [type, setType] = useState("DISCOUNT");
  const [reason, setReason] = useState("");

  if (loading && !data) return <Spinner />;
  if (error) return <ErrorNote error={error} onRetry={reload} />;
  const { debt: d, payments, adjustments } = data;

  const run = async (fn, ok) => {
    setBusy(true);
    try {
      setData(await fn());
      toast.success(ok);
      setDialog(null);
      setAmount("");
      setReason("");
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <Link to="/debts" className="inline-flex items-center gap-2 text-sm text-[#A2A1A8] hover:text-gray-700 mb-3"><ArrowLeft className="h-4 w-4" /> {t("Back to debts")}</Link>
      <PageHeader
        title={`${d.customerName} · ${d.orderCode || t("Debt")}`}
        subtitle={t("{{outlet}} · responsible: {{name}} · due {{date}}", { outlet: d.outletName || "", name: d.responsibleName || "—", date: dateOnly(d.dueDate) })}
        actions={
          <>
            <Badge tone={d.status === "SETTLED" ? "green" : d.overdue ? "red" : "amber"}>{label(d.status)}</Badge>
            {d.outstanding > 0 && can("payment:take") && <Button onClick={() => { setAmount(String(d.outstanding)); setDialog("pay"); }}>{t("Record payment")}</Button>}
            {d.outstanding > 0 && can("debt:adjust") && <Button variant="secondary" onClick={() => { setAmount(""); setDialog("adjust"); }}>{t("Discount, write off or correct")}</Button>}
          </>
        }
      />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <Stat label={t("Original debt")} value={money(d.originalAmount)} />
        <Stat label={t("Paid")} value={money(d.paidAmount)} tone="green" />
        <Stat label={t("Discounts, write-offs")} value={money(d.adjustedAmount)} />
        <Stat label={t("Still owed")} value={money(d.outstanding)} tone={d.outstanding > 0 ? "red" : "green"} sub={d.overdue ? t("{{count}} day(s) late", { count: d.daysOverdue }) : undefined} />
      </div>

      <div className="grid xl:grid-cols-2 gap-6">
        <Card>
          <SectionTitle>{t("Payments")}</SectionTitle>
          {payments.length === 0 ? <p className="text-sm text-[#A2A1A8]">{t("No payment yet.")}</p> : (
            <Table headers={[t("Receipt"), t("When"), t("Method"), { text: t("Amount"), right: true }, ""]} className="border-0">
              {payments.map((p) => (
                <tr key={p.id} className={p.kind === "REVERSAL" || p.reversed ? "text-gray-400" : ""}>
                  <td className="px-4 py-3">{p.receiptNumber}{p.kind === "REVERSAL" && <div className="text-xs">{t("Reversal: {{reason}}", { reason: p.reason })}</div>}{p.reversed && <div className="text-xs">{t("Reversed")}</div>}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{dateTime(p.at)}<div className="text-xs">{p.byName}</div></td>
                  <td className="px-4 py-3">{label(p.method)}</td>
                  <td className="px-4 py-3 text-right font-medium">{money(p.amount)}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button onClick={() => printReceipt({ business: user.businessName, payment: p, debt: d })} className="p-1.5 text-gray-500 hover:text-[#FF6F00]" aria-label={t("Print receipt")}><Printer className="h-4 w-4" /></button>
                    {can("debt:adjust") && p.kind === "DEBT_PAYMENT" && !p.reversed && (
                      <Button variant="ghost" size="sm" onClick={() => setDialog({ reverse: p })}>{t("Reverse")}</Button>
                    )}
                  </td>
                </tr>
              ))}
            </Table>
          )}
          <p className="text-xs text-[#A2A1A8] mt-3">{t("Payments are never edited. A mistake is cancelled by a reversal that stays in the record.")}</p>
        </Card>
        <Card>
          <SectionTitle>{t("Discounts, write-offs and corrections")}</SectionTitle>
          {adjustments.length === 0 ? <p className="text-sm text-[#A2A1A8]">{t("None.")}</p> : (
            <Table headers={[t("When"), t("Type"), { text: t("Amount"), right: true }, t("Reason")]} className="border-0">
              {adjustments.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3 whitespace-nowrap">{dateTime(a.at)}<div className="text-xs text-gray-500">{a.byName}</div></td>
                  <td className="px-4 py-3">{label(a.type)}</td>
                  <td className="px-4 py-3 text-right">{money(a.amount)}</td>
                  <td className="px-4 py-3 text-gray-600">{a.reason}</td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      </div>

      <Modal open={dialog === "pay"} title={t("Record a payment")} onClose={() => setDialog(null)}
        footer={<><Button variant="secondary" onClick={() => setDialog(null)}>{t("Cancel")}</Button>
          <Button loading={busy} disabled={!(Number(amount) > 0)} onClick={() => run(() => api.post(`/api/debts/${id}/payments`, { amount: Number(amount), method }), t("Payment recorded."))}>{t("Save payment")}</Button></>}>
        <p className="text-sm text-gray-600">
          <Trans i18nKey="Owed now: <b>{{amount}}</b>. Part payments are fine." values={{ amount: money(d.outstanding) }} components={{ b: <strong /> }} />
        </p>
        <Field label={t("Amount ({{currency}})", { currency: CURRENCY })}><Input type="number" min="0" max={d.outstanding} value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus /></Field>
        <Field label={t("Paid by")}><Select value={method} onChange={(e) => setMethod(e.target.value)}>{METHODS.filter((m) => m.value !== "CREDIT").map((m) => <option key={m.value} value={m.value}>{m.text}</option>)}</Select></Field>
      </Modal>

      <Modal open={dialog === "adjust"} title={t("Discount, write off or correct")} onClose={() => setDialog(null)}
        footer={<><Button variant="secondary" onClick={() => setDialog(null)}>{t("Cancel")}</Button>
          <Button loading={busy} disabled={!Number(amount) || !reason.trim()} onClick={() => run(() => api.post(`/api/debts/${id}/adjustments`, { type, amount: Number(amount), reason }), t("Recorded."))}>{t("Save")}</Button></>}>
        <Field label={t("What is it?")}>
          <Select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="DISCOUNT">{t("Discount (customer pays less)")}</option>
            <option value="WRITE_OFF">{t("Write off (give up on collecting)")}</option>
            <option value="CORRECTION">{t("Correction (fix a wrong amount)")}</option>
          </Select>
        </Field>
        <Field label={t("Amount to take off ({{currency}})", { currency: CURRENCY })} hint={type === "CORRECTION" ? t("Use a negative number to raise the debt.") : undefined}><Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
        <Field label={t("Reason (required)")}><Textarea value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
      </Modal>

      <Modal open={!!dialog?.reverse} title={t("Reverse this payment")} onClose={() => setDialog(null)}
        footer={<><Button variant="secondary" onClick={() => setDialog(null)}>{t("Cancel")}</Button>
          <Button variant="danger" loading={busy} disabled={!reason.trim()} onClick={() => run(() => api.post(`/api/payments/${dialog.reverse.id}/reverse`, { reason }), t("Payment reversed."))}>{t("Reverse payment")}</Button></>}>
        {dialog?.reverse && <p className="text-sm text-gray-600">{t("Receipt {{receipt}} for {{amount}} will be cancelled by a new entry, and the debt goes back up.", { receipt: dialog.reverse.receiptNumber, amount: money(dialog.reverse.amount) })}</p>}
        <Field label={t("Reason (required)")}><Textarea value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
      </Modal>
    </div>
  );
};

export default DebtDetail;
