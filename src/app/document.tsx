import type { ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import "@fontsource-variable/geist";
import "@/app/globals.css";
import { messages, type Locale } from "@/i18n/config";

const themeInit = "try{var t=localStorage.getItem('duximage-theme');document.documentElement.dataset.theme=['light','dark'].includes(t)?t:'system'}catch{}";

export function Document({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <html lang={locale} suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{ __html: themeInit }} /></head>
    <body><NextIntlClientProvider locale={locale} messages={messages[locale]}>{children}</NextIntlClientProvider></body>
  </html>;
}
