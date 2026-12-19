"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search, X } from "lucide-react";
import { activeTools, categories, toolCopy, type Category } from "@/features/tools";
import { localized, route, type Locale } from "@/i18n/config";
import { Button } from "./ui/button";

const normalize = (text: string) => text.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").replace(/đ/g, "d");

export function Directory({ locale, standalone = false }: { locale: Locale; standalone?: boolean }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<Category | "all">("all");
  const l = (en: string, vi: string) => localized(locale, en, vi);
  const results = activeTools.filter(tool => {
    const copy = toolCopy(tool, locale);
    return (category === "all" || tool.category === category) && normalize([copy.name, copy.summary, tool.id].join(" ")).includes(normalize(search.trim()));
  });
  const Heading = standalone ? "h1" : "h2";
  return <section id="tools" className={"directory container" + (standalone ? " directory-standalone" : "")} aria-labelledby="directory-title">
    <div className="directory-heading">
      <div>
        <p className="section-kicker">{l("THE TOOLKIT", "BỘ CÔNG CỤ")}</p>
        <Heading id="directory-title">{l("Explore all tools", "Khám phá các công cụ")}</Heading>
        <p className="section-description">{l("Find the right tool for your next image task.", "Tìm công cụ phù hợp cho tác vụ hình ảnh tiếp theo.")}</p>
      </div>
      <div className="search-field">
        <Search size={18} aria-hidden="true" />
        <input value={search} onChange={event => setSearch(event.target.value)} type="search" aria-label={l("Search tools", "Tìm công cụ")} placeholder={l("Search tools…", "Tìm công cụ…")} />
        {search && <button type="button" aria-label={l("Clear search", "Xóa tìm kiếm")} onClick={() => setSearch("")}><X size={15} /></button>}
      </div>
    </div>
    <div className="category-list" role="group" aria-label={l("Filter by category", "Lọc theo danh mục")}>
      <button type="button" aria-pressed={category === "all"} onClick={() => setCategory("all")}>{l("All tools", "Tất cả")}</button>
      {(Object.keys(categories) as Category[]).map(key => <button key={key} type="button" aria-pressed={category === key} onClick={() => setCategory(key)}>{categories[key][locale]}</button>)}
    </div>
    <p className="sr-only" aria-live="polite">{results.length} {l("tools found", "công cụ được tìm thấy")}</p>
    {results.length ? <div className="tool-grid">{results.map(tool => {
      const { name, summary } = toolCopy(tool, locale);
      const Icon = tool.icon;
      return <Link className="tool-card" key={tool.id} href={route(locale, tool.id)} prefetch={false}>
        <span className={"tool-icon tone-" + tool.color}><Icon size={21} strokeWidth={1.85} aria-hidden="true" /></span>
        <ArrowUpRight className="card-arrow" size={17} aria-hidden="true" />
        <h3>{name}</h3>
        <p>{summary}</p>
      </Link>;
    })}</div> : <div className="no-results"><Search size={25} aria-hidden="true" /><h3>{l("No matching tools", "Không tìm thấy công cụ")}</h3><p>{l("Try a different search or reset the filters.", "Hãy thử từ khóa khác hoặc đặt lại bộ lọc.")}</p><Button variant="outline" onClick={() => { setSearch(""); setCategory("all"); }}>{l("Reset filters", "Đặt lại bộ lọc")}</Button></div>}
  </section>;
}
