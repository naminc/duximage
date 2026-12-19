"use client";

import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { ChevronDown, Globe2, Monitor, Moon, Sun } from "lucide-react";
import { localized, route, type Locale } from "@/i18n/config";

const themeOptions = ["system", "light", "dark"] as const;
type Theme = typeof themeOptions[number];
const key = "duximage-theme";
const eventName = "duximage-theme-change";
const subscribe = (notify: () => void) => {
  window.addEventListener(eventName, notify);
  window.addEventListener("storage", notify);
  return () => { window.removeEventListener(eventName, notify); window.removeEventListener("storage", notify); };
};
function getTheme(): Theme {
  return themeOptions.find(theme => theme === document.documentElement.dataset.theme) ?? "system";
}
function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem(key, theme); } catch { /* The current tab still updates. */ }
  window.dispatchEvent(new Event(eventName));
}

export function HeaderControls({ locale, slug }: { locale: Locale; slug: string }) {
  const mode = useSyncExternalStore(subscribe, getTheme, () => "system" as const);
  const l = (en: string, vi: string) => localized(locale, en, vi);
  const other = locale === "en" ? "vi" : "en";
  const Icon = mode === "dark" ? Moon : mode === "light" ? Sun : Monitor;
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const sync = (event: StorageEvent) => {
      if (event.key === key) document.documentElement.dataset.theme = themeOptions.find(theme => theme === event.newValue) ?? "system";
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  return <>
    <Link className="language-link" href={route(other, slug)} hrefLang={other} title={other === "vi" ? "Tiếng Việt" : "English"} aria-label={l("EN, Switch to Vietnamese", "VI, Chuyển sang tiếng Anh")}><Globe2 size={17} aria-hidden="true" /><span>{locale.toUpperCase()}</span><ChevronDown size={12} aria-hidden="true" /></Link>
    <label className="theme-control" title={l("Theme", "Giao diện")}>
      <Icon size={17} aria-hidden="true" />
      <span className="mobile-theme-label">{l("Theme", "Giao diện")}<ChevronDown size={12} aria-hidden="true" /></span>
      <select aria-label={l("Theme", "Giao diện")} value={mode} onChange={event => setTheme(event.target.value as Theme)}>
        <option value="system">{l("System", "Hệ thống")}</option><option value="light">{l("Light", "Sáng")}</option><option value="dark">{l("Dark", "Tối")}</option>
      </select>
    </label>
  </>;
}
