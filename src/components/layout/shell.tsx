import Link from "next/link";
import { ArrowUpRight, Box, Code2, Images } from "lucide-react";
import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { localized, route, type Locale } from "@/i18n/config";
import { HeaderControls } from "./header-controls";
import { HeaderMenu } from "./header-menu";

export function Brand({ locale }: { locale: Locale }) {
  return <Link href={route(locale)} className="brand" aria-label="DuxImage"><span className="brand-mark"><Images size={19} strokeWidth={2.15} aria-hidden="true" /></span><span>DuxImage</span></Link>;
}

export async function Shell({ locale, slug, children }: { locale: Locale; slug: string; children: ReactNode }) {
  const t = await getTranslations({ locale, namespace: "site" });
  const l = (en: string, vi: string) => localized(locale, en, vi);
  return <>
    <a href="#main" className="skip-link">{t("skip")}</a>
    <header className="site-header">
      <div className="container header-inner">
        <Brand locale={locale} />
        <HeaderMenu key={slug} locale={locale}>
          <nav aria-label={l("Main navigation", "Điều hướng chính")} className="main-nav">
            <Link href={route(locale, "tools")} aria-current={slug === "tools" ? "page" : undefined}>{t("tools")}</Link>
            <Link href={route(locale) + "#features"}>{t("features")}</Link>
            <Link href={route(locale, "about")} aria-current={slug === "about" ? "page" : undefined}>{t("about")}</Link>
            <a className="mobile-ecosystem" href="https://stackdux.com">StackDux <ArrowUpRight size={13} aria-hidden="true" /></a>
          </nav>
          <div className="header-actions">
            <HeaderControls locale={locale} slug={slug} />
            <a className="ecosystem-link" href="https://stackdux.com"><Box size={15} aria-hidden="true" /> StackDux <ArrowUpRight size={13} aria-hidden="true" /></a>
          </div>
        </HeaderMenu>
      </div>
    </header>
    <main id="main">{children}</main>
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand"><Brand locale={locale} /><p>{t("tagline")}</p></div>
          <div><h2>{l("Product", "Sản phẩm")}</h2><Link href={route(locale, "tools")}>{t("tools")}</Link><Link href={route(locale, "about")}>{t("about")}</Link></div>
          <div><h2>{l("Resources", "Tài nguyên")}</h2><Link href={route(locale, "privacy")}>{l("Privacy Policy", "Chính sách riêng tư")}</Link><Link href={route(locale, "terms")}>{l("Terms of Use", "Điều khoản sử dụng")}</Link><Link href={route(locale, "licenses")}>{l("Open-source licenses", "Giấy phép nguồn mở")}</Link></div>
          <div className="footer-ecosystem"><h2>{l("Ecosystem", "Hệ sinh thái")}</h2><a href="https://stackdux.com">StackDux <ArrowUpRight size={13} aria-hidden="true" /></a><a href="https://booth.stackdux.com">DuxBooth <ArrowUpRight size={13} aria-hidden="true" /></a><a href="https://github.com/stackdux"><Code2 size={14} aria-hidden="true" /> GitHub <ArrowUpRight size={13} aria-hidden="true" /></a></div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} StackDux.</span>
          <span className="footer-credit">{l("Built by", "Phát triển bởi")} <a href="https://naminc.dev">naminc</a></span>
        </div>
      </div>
    </footer>
  </>;
}
