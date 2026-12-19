export const locales = ["en", "vi"] as const;
export type Locale = typeof locales[number];
export const localized = (locale: Locale, en: string, vi: string) => locale === "vi" ? vi : en;
export const site = "https://image.stackdux.com";
export function route(locale: Locale, slug = "") {
  const prefix = locale === "vi" ? "/vi" : "";
  return slug ? prefix + "/" + slug + "/" : prefix + "/";
}
export const messages = {
  en: { site: { tools: "All tools", features: "Features", about: "About", skip: "Skip to content", tagline: "Free, private & powerful image tools." } },
  vi: { site: { tools: "Tất cả công cụ", features: "Tính năng", about: "Giới thiệu", skip: "Chuyển đến nội dung", tagline: "Công cụ hình ảnh miễn phí, riêng tư và mạnh mẽ." } }
};
