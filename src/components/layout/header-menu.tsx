"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Menu, X } from "lucide-react";
import { localized, type Locale } from "@/i18n/config";

export function HeaderMenu({ locale, children }: { locale: Locale; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const label = open
    ? localized(locale, "Close menu", "Đóng menu")
    : localized(locale, "Open menu", "Mở menu");
  const Icon = open ? X : Menu;

  useEffect(() => {
    if (!open) return;

    const compactHeader = window.matchMedia("(max-width: 800px)");
    function closeOnDesktop(event: MediaQueryListEvent) {
      if (!event.matches) setOpen(false);
    }
    function closeOnOutsidePress(event: PointerEvent) {
      const target = event.target;
      if (target instanceof Node && !toggle.current?.contains(target) && !panel.current?.contains(target)) {
        setOpen(false);
      }
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      setOpen(false);
      toggle.current?.focus();
    }

    compactHeader.addEventListener("change", closeOnDesktop);
    document.addEventListener("pointerdown", closeOnOutsidePress);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      compactHeader.removeEventListener("change", closeOnDesktop);
      document.removeEventListener("pointerdown", closeOnOutsidePress);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return <>
    <button
      ref={toggle}
      className="header-menu-toggle"
      type="button"
      aria-label={label}
      aria-expanded={open}
      aria-controls={panelId}
      onClick={() => setOpen(!open)}
    >
      <Icon size={21} aria-hidden="true" />
    </button>
    <div
      ref={panel}
      id={panelId}
      className="header-panel"
      data-open={open}
      onClick={event => {
        if (open && event.target instanceof Element && event.target.closest("a[href]")) setOpen(false);
      }}
    >
      {children}
    </div>
  </>;
}
