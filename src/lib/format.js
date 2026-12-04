import i18n, { currentLocale, t_ } from "../i18n";

const numberLocale = () => currentLocale();

/** The currency written next to amounts. One place to change it (for example to FCFA). */
export const CURRENCY = "RWF";

export const money = (n) =>
  `${CURRENCY} ${Number(n || 0).toLocaleString(numberLocale(), { maximumFractionDigits: 0 })}`;

export const number = (n) => Number(n || 0).toLocaleString(numberLocale());

export const dateTime = (v) =>
  v
    ? new Date(v).toLocaleString(currentLocale(), {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

export const dateOnly = (v) =>
  v
    ? new Date(v).toLocaleDateString(currentLocale(), { day: "2-digit", month: "short", year: "numeric" })
    : "";

export const today = () => new Date().toISOString().slice(0, 10);

export const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
};

/** The English words for the values the server sends (roles, statuses, methods, movement types...). */
const ENUM_TEXT = {
  // Roles
  SUPER_ADMIN: t_("Platform administrator"),
  OWNER: t_("Owner"),
  OVERALL_MANAGER: t_("Overall manager"),
  MANAGER: t_("Manager"),
  WAITER: t_("Waiter"),
  // Statuses of people, outlets and debts
  ACTIVE: t_("Active"),
  INACTIVE: t_("Inactive"),
  SUSPENDED: t_("Suspended"),
  PENDING: t_("Pending"),
  OPEN: t_("Open"),
  PAUSED: t_("Paused"),
  PARTIAL: t_("Partly paid"),
  SETTLED: t_("Settled"),
  WRITTEN_OFF: t_("Written off"),
  PAID: t_("Paid"),
  UNPAID: t_("Unpaid"),
  // Outlet types
  RESTAURANT: t_("Restaurant"),
  BAR: t_("Bar"),
  // Payment methods
  CASH: t_("Cash"),
  CARD: t_("Card"),
  MOBILE_MONEY: t_("Mobile money"),
  CREDIT: t_("Credit"),
  // Payment kinds
  ORDER_PAYMENT: t_("Order payment"),
  DEBT_PAYMENT: t_("Debt payment"),
  REVERSAL: t_("Reversal"),
  // Stock movements
  RECEIVE: t_("Received"),
  SALE: t_("Sale"),
  TRANSFER_IN: t_("Transfer in"),
  TRANSFER_OUT: t_("Transfer out"),
  BREAKAGE: t_("Breakage"),
  WASTE: t_("Waste"),
  RETURN: t_("Return"),
  CORRECTION: t_("Correction"),
  // Debt adjustments
  DISCOUNT: t_("Discount"),
  WRITE_OFF: t_("Write-off"),
  // Order statuses
  PENDING_APPROVAL: t_("Waiting for approval"),
  APPROVED: t_("To serve"),
  DELIVERED: t_("Delivered"),
  REJECTED: t_("Rejected"),
  CANCELLED: t_("Cancelled"),
  // Units
  BASE: t_("Single units"),
  PACK: t_("Packs"),
};

const humanize = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase());

/** Turns a value from the server (e.g. MOBILE_MONEY) into words in the current language. */
export const label = (value) => {
  const english = ENUM_TEXT[value];
  return english ? i18n.t(english) : humanize(value);
};

const tone = (text, color) => ({
  get text() {
    return i18n.t(text);
  },
  tone: color,
});

export const ORDER_STATUS = {
  PENDING_APPROVAL: tone(ENUM_TEXT.PENDING_APPROVAL, "amber"),
  APPROVED: tone(ENUM_TEXT.APPROVED, "blue"),
  DELIVERED: tone(ENUM_TEXT.DELIVERED, "green"),
  REJECTED: tone(ENUM_TEXT.REJECTED, "red"),
  CANCELLED: tone(ENUM_TEXT.CANCELLED, "gray"),
};

export const PAYMENT_STATUS = {
  PAID: tone(ENUM_TEXT.PAID, "green"),
  PARTIAL: tone(ENUM_TEXT.PARTIAL, "amber"),
  UNPAID: tone(ENUM_TEXT.UNPAID, "red"),
};

const method = (value) => ({
  value,
  get text() {
    return label(value);
  },
});

export const METHODS = [method("CASH"), method("CARD"), method("MOBILE_MONEY"), method("CREDIT")];
