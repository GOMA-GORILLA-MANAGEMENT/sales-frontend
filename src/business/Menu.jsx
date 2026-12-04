import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { api } from "../lib/http";
import { toast } from "../utils/toast";
import { money, CURRENCY } from "../lib/format";
import { useAuth } from "../context/AuthContext";
import i18n from "../i18n";
import { PageHeader, Card, Button, Badge, Table, Spinner, ErrorNote, Empty, Modal, Field, Input, Select, Toggle, Textarea, Combobox, useLoad } from "../components/ui/kit";

// Unit names are saved as typed, so the suggested ones are written in the language in use.
const blankVariant = (label = "") => ({
  id: null, label, sellPrice: "", baseUnitName: i18n.t("bottle"), sold: false, packUnitName: i18n.t("crate"), unitsPerPack: "24", packPrice: "",
  tracked: true, lowStockThreshold: "5", active: true,
});

const fromView = (v) => ({
  id: v.id, label: v.label, sellPrice: String(v.sellPrice), baseUnitName: v.baseUnitName, sold: !!v.packUnitName,
  packUnitName: v.packUnitName || i18n.t("crate"), unitsPerPack: v.unitsPerPack ? String(v.unitsPerPack) : "24",
  packPrice: v.packPrice != null ? String(v.packPrice) : "", tracked: v.tracked, lowStockThreshold: String(v.lowStockThreshold ?? 0), active: v.active,
});

const Menu = () => {
  const { t } = useTranslation();
  const { can } = useAuth();
  const { data, error, loading, reload } = useLoad(() => api.get("/api/menu"));
  const [editing, setEditing] = useState(null); // null | {} (new) | product
  const manage = can("menu:manage");

  return (
    <div>
      <PageHeader
        title={t("Menu")}
        subtitle={t("What you sell, its prices and how it is counted in stock.")}
        actions={manage && <Button onClick={() => setEditing({})}><Plus className="h-4 w-4" /> {t("Add item")}</Button>}
      />
      {error && <ErrorNote error={error} onRetry={reload} />}
      {loading ? (
        <Spinner />
      ) : data && data.length === 0 ? (
        <Empty title={t("The menu is empty")} hint={manage ? t("Add your first item, for example Fanta or Grilled fish.") : t("The owner has not added items yet.")} />
      ) : (
        <div className="grid lg:grid-cols-2 gap-4">
          {(data || []).map((p) => (
            <Card key={p.id} className={p.active ? "" : "opacity-60"}>
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <p className="font-semibold text-gray-900">{p.name}</p>
                  <p className="text-xs text-[#A2A1A8]">{p.category || t("No category")}</p>
                </div>
                <div className="flex items-center gap-2">
                  {!p.active && <Badge>{t("Hidden")}</Badge>}
                  {manage && <Button variant="ghost" size="sm" onClick={() => setEditing(p)}><Pencil className="h-4 w-4" /> {t("Edit")}</Button>}
                </div>
              </div>
              <Table headers={[p.hasSizes ? t("Size") : t("Unit"), { text: t("Price"), right: true }, t("Sold by"), t("Stock")]} className="border-0">
                {p.variants.filter((v) => v.active).map((v) => (
                  <tr key={v.id}>
                    <td className="px-4 py-2.5">{p.hasSizes ? v.label : v.baseUnitName}</td>
                    <td className="px-4 py-2.5 text-right font-medium">{money(v.sellPrice)}</td>
                    <td className="px-4 py-2.5 text-gray-600">
                      {v.packUnitName ? t("{{unit}} or {{pack}} of {{count}}", { unit: v.baseUnitName, pack: v.packUnitName, count: v.unitsPerPack }) : v.baseUnitName}
                    </td>
                    <td className="px-4 py-2.5">{v.tracked ? <Badge tone="blue">{t("Counted")}</Badge> : <Badge>{t("Not counted")}</Badge>}</td>
                  </tr>
                ))}
              </Table>
            </Card>
          ))}
        </div>
      )}
      {editing && <ItemDialog product={editing.id ? editing : null} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(true); }} />}
    </div>
  );
};

const ItemDialog = ({ product, onClose, onSaved }) => {
  const { t } = useTranslation();
  const [name, setName] = useState(product?.name || "");
  const [category, setCategory] = useState(product?.category || "");
  const [description, setDescription] = useState(product?.description || "");
  const [hasSizes, setHasSizes] = useState(product?.hasSizes ?? false);
  const [active, setActive] = useState(product?.active ?? true);
  const [variants, setVariants] = useState(product ? product.variants.filter((v) => v.active).map(fromView) : [blankVariant("Standard")]);
  const [busy, setBusy] = useState(false);

  const DRINK = /drink|beer|soda|juice|water|wine|spirit|whisk|liquor|beverage|soft|fanta|coke|boisson|bi[eè]re|jus|eau|vin|liqueur|alcool|ibinyobwa|inzoga|byeri|amazi|umutobe/i;
  const changeCategory = (value) => {
    setCategory(value);
    // Drinks come in crates of 24 unless the manager says otherwise when receiving them.
    if (!product && DRINK.test(value)) {
      setVariants((vs) => vs.map((v) => (v.sold ? v : { ...v, sold: true, packUnitName: t("crate"), unitsPerPack: "24", baseUnitName: t("bottle") })));
    }
  };

  const setV = (i, patch) => setVariants((vs) => vs.map((v, j) => (j === i ? { ...v, ...patch } : v)));

  const changeSizes = (on) => {
    setHasSizes(on);
    setVariants((vs) => (on ? (vs.length >= 2 ? vs : [{ ...vs[0], label: t("Small") }, { ...blankVariant(t("Large")), baseUnitName: vs[0].baseUnitName }]) : [{ ...vs[0], label: "Standard" }]));
  };

  const valid =
    name.trim() &&
    variants.every((v) => v.sellPrice !== "" && Number(v.sellPrice) >= 0 && (!hasSizes || v.label.trim()) && (!v.sold || Number(v.unitsPerPack) >= 2));

  const save = async () => {
    setBusy(true);
    try {
      const body = {
        name, category: category || null, description: description || null, hasSizes, active,
        variants: variants.map((v) => ({
          id: v.id, label: hasSizes ? v.label : "Standard", sellPrice: Number(v.sellPrice), baseUnitName: v.baseUnitName || "piece",
          packUnitName: v.sold ? v.packUnitName : null, unitsPerPack: v.sold ? Number(v.unitsPerPack) : null,
          packPrice: v.sold && v.packPrice !== "" ? Number(v.packPrice) : null, tracked: v.tracked,
          lowStockThreshold: Number(v.lowStockThreshold) || 0, active: v.active,
        })),
      };
      if (product) await api.put(`/api/menu/${product.id}`, body);
      else await api.post("/api/menu", body);
      toast.success(product ? t("Item updated.") : t("Item added to the menu."));
      onSaved();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open wide title={product ? t("Edit {{name}}", { name: product.name }) : t("Add a menu item")} onClose={onClose}
      footer={<><Button variant="secondary" onClick={onClose}>{t("Cancel")}</Button><Button loading={busy} disabled={!valid} onClick={save}>{t("Save item")}</Button></>}>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label={t("Name")}><Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("Fanta Orange")} autoFocus /></Field>
        <Field label={t("Category")} hint={t("Drinks are set up with 24 bottles in a crate by default.")}>
          <Combobox value={category} onChange={changeCategory} options={[t("Soft drinks"), t("Beer"), t("Wine"), t("Spirits"), t("Water and juice"), t("Food"), t("Other")]} placeholder={t("Soft drinks")} />
        </Field>
      </div>
      <Field label={t("Description (optional)")}><Textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} /></Field>

      <div className="rounded-[10px] border border-gray-200 p-4">
        <Toggle checked={hasSizes} onChange={changeSizes} label={t("Does it come in different sizes?")} hint={t("For example a small and a large bottle. Each size has its own price and its own stock.")} />
      </div>

      <div className="space-y-4">
        {variants.map((v, i) => (
          <div key={i} className="rounded-[10px] border border-gray-200 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-gray-800">{hasSizes ? t("Size {{number}}", { number: i + 1 }) : t("Price and stock")}</p>
              {hasSizes && variants.length > 2 && (
                <button onClick={() => setVariants((vs) => vs.filter((_, j) => j !== i))} className="text-gray-400 hover:text-red-600" aria-label={t("Remove size")}><Trash2 className="h-4 w-4" /></button>
              )}
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              {hasSizes && <Field label={t("Size name")}><Input value={v.label} onChange={(e) => setV(i, { label: e.target.value })} placeholder={t("Small")} /></Field>}
              <Field label={t("Selling price ({{currency}})", { currency: CURRENCY })}><Input type="number" min="0" value={v.sellPrice} onChange={(e) => setV(i, { sellPrice: e.target.value })} /></Field>
              <Field label={t("Smallest unit")}><Input value={v.baseUnitName} onChange={(e) => setV(i, { baseUnitName: e.target.value })} placeholder={t("bottle")} /></Field>
            </div>
            <Toggle checked={v.tracked} onChange={(x) => setV(i, { tracked: x })} label={t("Count it in stock")} hint={t("Switch off for dishes made to order, like grilled fish.")} />
            {v.tracked && (
              <>
                <Toggle checked={v.sold} onChange={(x) => setV(i, { sold: x })} label={t("It also comes in bigger units (crate, carton, pack)")} />
                {v.sold && (
                  <div className="grid sm:grid-cols-3 gap-4">
                    <Field label={t("Bigger unit")}><Input value={v.packUnitName} onChange={(e) => setV(i, { packUnitName: e.target.value })} placeholder={t("crate")} /></Field>
                    <Field label={t("How many {{unit}} in one {{pack}}?", { unit: v.baseUnitName || t("units"), pack: v.packUnitName || t("pack") })}>
                      <Input type="number" min="2" value={v.unitsPerPack} onChange={(e) => setV(i, { unitsPerPack: e.target.value })} />
                    </Field>
                    <Field label={t("Price per whole one (optional)")} hint={t("Leave empty to multiply the unit price")}>
                      <Input type="number" min="0" value={v.packPrice} onChange={(e) => setV(i, { packPrice: e.target.value })} />
                    </Field>
                  </div>
                )}
                <Field label={t("Warn me when stock falls to")} hint={t("Counted in: {{unit}}", { unit: v.baseUnitName || t("units") })}>
                  <Input type="number" min="0" value={v.lowStockThreshold} onChange={(e) => setV(i, { lowStockThreshold: e.target.value })} className="max-w-[160px]" />
                </Field>
              </>
            )}
          </div>
        ))}
        {hasSizes && (
          <Button variant="secondary" size="sm" onClick={() => setVariants((vs) => [...vs, { ...blankVariant(""), baseUnitName: vs[0]?.baseUnitName || t("bottle") }])}>
            <Plus className="h-4 w-4" /> {t("Add another size")}
          </Button>
        )}
      </div>

      {product && <Toggle checked={active} onChange={setActive} label={t("Shown on the menu")} hint={t("Switch off to hide it from waiters without losing its history.")} />}
    </Modal>
  );
};

export default Menu;
