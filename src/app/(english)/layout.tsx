import type { ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";
import { Document } from "../document";

export default function Layout({ children }: { children: ReactNode }) {
  setRequestLocale("en");
  return <Document locale="en">{children}</Document>;
}
