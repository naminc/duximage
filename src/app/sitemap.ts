import type { MetadataRoute } from "next";
import { slugs } from "@/features/tools";
import { locales, route, site } from "@/i18n/config";

export const dynamic = "force-static";
export default function sitemap(): MetadataRoute.Sitemap {
  return slugs.flatMap(slug => locales.map(locale => ({
    url: site + route(locale, slug),
    alternates: { languages: { en: site + route("en", slug), vi: site + route("vi", slug), "x-default": site + route("en", slug) } }
  })));
}
