import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronRight, ShieldCheck } from "lucide-react";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Directory } from "@/components/directory";
import { Home } from "@/components/home";
import { Information, infoCopy, type InfoPage } from "@/components/information";
import { Shell } from "@/components/layout/shell";
import { Workspace } from "@/components/workspace/workspace";
import { activeTools, categories, information, toolCopy } from "@/features/tools";
import { localized, route, site, type Locale } from "@/i18n/config";

export function metadata(locale: Locale, slug: string): Metadata {
  const l = (en: string, vi: string) => localized(locale, en, vi);
  const tool = activeTools.find(item => item.id === slug);
  const info = slug !== "tools" && information.some(item => item === slug) ? infoCopy(slug as InfoPage, locale) : undefined;
  const toolText = tool ? toolCopy(tool, locale) : undefined;
  const title = toolText?.name ?? info?.[0] ?? (slug === "tools" ? l("Free online image tools", "Công cụ ảnh trực tuyến miễn phí") : l("Free, private & powerful image tools", "Công cụ ảnh miễn phí, riêng tư và mạnh mẽ"));
  const description = toolText?.description ?? info?.[1] ?? (slug === "tools" ? l("Browse all local image tools: compress, convert, resize, crop, remove backgrounds, edit, and more.", "Duyệt công cụ xử lý ảnh trên thiết bị: nén, chuyển đổi, đổi kích thước, cắt, xóa nền và chỉnh sửa.") : l("Compress, convert, resize, and transform your images directly in your browser. No uploads, no accounts, no limits imposed by subscriptions.", "Nén ảnh, chuyển đổi, đổi kích thước và chỉnh sửa ngay trong trình duyệt. Miễn phí và không cần tải ảnh lên."));
  const canonical = site + route(locale, slug);
  const named = slug ? title + " | DuxImage" : "DuxImage — " + title;
  return {
    metadataBase: new URL(site),
    title: named, description,
    alternates: { canonical, languages: { en: site + route("en", slug), vi: site + route("vi", slug), "x-default": site + route("en", slug) } },
    openGraph: { type: "website", url: canonical, siteName: "DuxImage", title: named, description, locale: locale === "vi" ? "vi_VN" : "en_US", alternateLocale: locale === "vi" ? ["en_US"] : ["vi_VN"], images: [{ url: "/images/social.png", width: 1200, height: 630, alt: "DuxImage" }] },
    twitter: { card: "summary_large_image", title: named, description, images: ["/images/social.png"] },
    icons: { icon: "/icons/icon.svg", apple: "/icons/apple-touch.png" },
    manifest: "/manifest.webmanifest"
  };
}

function StructuredData({ locale, slug, title }: { locale: Locale; slug: string; title: string }) {
  const tool = activeTools.some(item => item.id === slug);
  const url = site + route(locale, slug);
  const graph = [
    ...(!slug || tool ? [{ "@type": "WebApplication", name: tool ? title : "DuxImage", applicationCategory: "MultimediaApplication", operatingSystem: "Web browser", url, inLanguage: locale, isAccessibleForFree: true, offers: { "@type": "Offer", price: 0, priceCurrency: "USD" }, publisher: { "@type": "Organization", name: "StackDux", url: "https://stackdux.com" } }] : []),
    ...(slug ? [{ "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "DuxImage", item: site + route(locale) },
      ...(tool ? [{ "@type": "ListItem", position: 2, name: localized(locale, "All tools", "Tất cả công cụ"), item: site + route(locale, "tools") }] : []),
      { "@type": "ListItem", position: tool ? 3 : 2, name: title, item: url }
    ] }] : [])
  ];
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c") }} />;
}

export default function Site({ locale, slug }: { locale: Locale; slug: string }) {
  setRequestLocale(locale);
  const l = (en: string, vi: string) => localized(locale, en, vi);
  const tool = activeTools.find(item => item.id === slug);
  if (!slug) return <Shell locale={locale} slug={slug}><StructuredData locale={locale} slug={slug} title="DuxImage" /><Home locale={locale} /></Shell>;
  if (slug === "tools") return <Shell locale={locale} slug={slug}><StructuredData locale={locale} slug={slug} title={l("All tools", "Tất cả công cụ")} /><Directory locale={locale} standalone /></Shell>;
  if (!tool) {
    if (!information.some(item => item === slug)) notFound();
    return <Shell locale={locale} slug={slug}><StructuredData locale={locale} slug={slug} title={infoCopy(slug as InfoPage, locale)[0]} /><Information slug={slug as InfoPage} locale={locale} /></Shell>;
  }
  const { name, description, question, answer } = toolCopy(tool, locale);
  const alternatives = [...activeTools.filter(item => item.id !== tool.id && item.category === tool.category), ...activeTools.filter(item => item.category !== tool.category)].slice(0, 3);
  const Icon = tool.icon;
  return <Shell locale={locale} slug={slug}>
    <StructuredData locale={locale} slug={slug} title={name} />
    <div className="container tool-page">
      <nav className="breadcrumbs" aria-label={l("Breadcrumb", "Đường dẫn điều hướng")}><Link href={route(locale, "tools")}>{l("All tools", "Tất cả công cụ")}</Link><ChevronRight size={14} aria-hidden="true" /><span>{categories[tool.category][locale]}</span></nav>
      <header className="tool-intro"><div><span className={"tool-icon tone-" + tool.color}><Icon size={24} aria-hidden="true" /></span><h1>{name}</h1></div><p>{description}</p></header>
      <Workspace key={tool.id} tool={tool.id} batch={tool.batch} locale={locale} />
      <div className="workspace-note"><ShieldCheck size={16} /><p>{l("Images stay on your device. Up to 24 files, 32 MB per file, 160 MB per batch, and 24 megapixels per image. Performance depends on your device.", "Ảnh luôn ở trên thiết bị. Tối đa 24 tệp, 32 MB mỗi tệp, 160 MB mỗi lô và 24 megapixel mỗi ảnh. Hiệu suất tùy thiết bị.")}</p></div>
      <div className="tool-details">
        <section><h2>{l("Frequently asked questions", "Câu hỏi thường gặp")}</h2><details open><summary>{question}</summary><p>{answer}</p></details></section>
        <section><h2>{l("Related tools", "Công cụ liên quan")}</h2><div className="related-tools">{alternatives.map(item => <Link href={route(locale, item.id)} key={item.id}><item.icon size={17} />{toolCopy(item, locale).name}<ArrowRight size={15} /></Link>)}</div></section>
      </div>
    </div>
  </Shell>;
}
