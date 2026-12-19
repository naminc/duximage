import { getRequestConfig } from "next-intl/server";
import { messages } from "./config";

export default getRequestConfig(async ({ requestLocale }) => {
  const locale = await requestLocale === "vi" ? "vi" : "en";
  return { locale, messages: messages[locale] };
});
