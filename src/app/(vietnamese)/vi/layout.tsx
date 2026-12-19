import type { ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";
import { Document } from "../../document";

export default function Layout({ children }: { children: ReactNode }) {
  setRequestLocale("vi");
  return <Document locale="vi">{children}</Document>;
}
