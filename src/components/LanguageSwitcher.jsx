import React, { useEffect, useRef, useState } from "react";
import { Languages, Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LANGUAGES } from "../i18n";
import { cn } from "../lib/utils";

/** A small button that shows the current language (FR / EN / RW) and opens the list of languages. */
const LanguageSwitcher = ({ className, align = "right" }) => {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const current = LANGUAGES.find((l) => l.code === i18n.resolvedLanguage) || LANGUAGES[0];

  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (e.type === "keydown" ? e.key === "Escape" : ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("touchstart", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("touchstart", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div className={cn("relative flex-shrink-0", className)} ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-2.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t("Language")}
        title={t("Language")}
      >
        <Languages className="h-4 w-4 text-gray-500" />
        {current.short}
      </button>
      {open && (
        <div
          role="menu"
          className={cn(
            "absolute top-full mt-2 w-44 rounded-[12px] border border-gray-200 bg-white p-1.5 shadow-xl z-50",
            align === "left" ? "left-0" : "right-0"
          )}
        >
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              role="menuitemradio"
              aria-checked={l.code === current.code}
              lang={l.code}
              onClick={() => {
                i18n.changeLanguage(l.code);
                setOpen(false);
              }}
              className={cn(
                "flex w-full items-center justify-between gap-3 rounded-[8px] px-3 py-2.5 text-sm hover:bg-gray-50",
                l.code === current.code ? "text-[#FF6F00] font-medium" : "text-gray-700"
              )}
            >
              {l.name}
              {l.code === current.code && <Check className="h-4 w-4" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default LanguageSwitcher;
