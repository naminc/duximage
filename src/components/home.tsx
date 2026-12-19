import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, BadgeCheck, ImageOff, LockKeyhole, ScanLine, ShieldCheck, UserRoundX } from "lucide-react";
import { localized, route, type Locale } from "@/i18n/config";
import { Button } from "./ui/button";
import { Comparison } from "./comparison";
import { Directory } from "./directory";

export function Home({ locale }: { locale: Locale }) {
  const l = (en: string, vi: string) => localized(locale, en, vi);
  return <>
    <section className="hero">
      <div className="container hero-grid">
        <div className="hero-copy">
          <p className="section-kicker hero-kicker"><ScanLine size={16} aria-hidden="true" />{l("THE PRIVATE IMAGE TOOLKIT", "BỘ CÔNG CỤ ẢNH RIÊNG TƯ")}</p>
          <h1>{l("Powerful image tools.", "Công cụ ảnh mạnh mẽ.")}<br /><span>{l("Completely free.", "Hoàn toàn miễn phí.")}</span></h1>
          <p className="hero-description">{l("Compress, convert, resize, and transform your images directly in your browser. No uploads, no accounts, no limits imposed by subscriptions.", "Nén, chuyển đổi, đổi kích thước và biến đổi ảnh ngay trong trình duyệt. Không tải ảnh lên, không cần tài khoản hay gói thuê bao.")}</p>
          <div className="hero-actions">
            <Button asChild><a href="#tools">{l("Explore all tools", "Khám phá công cụ")}<ArrowRight size={17} /></a></Button>
            <Button asChild variant="outline"><a href="#features">{l("How it works", "Cách hoạt động")}<ArrowDown size={16} /></a></Button>
          </div>
        </div>
        <figure className="demo">
          <figcaption className="demo-heading"><span><span className="demo-icon"><ImageOff size={15} aria-hidden="true" /></span>{l("Background remover", "Xóa nền ảnh")}</span><Link href={route(locale, "remove-background")}>{l("Try it", "Dùng thử")}<ArrowUpRight size={14} /></Link></figcaption>
          <Comparison before="/images/iris-original.webp" after="/images/iris-cutout.webp" beforeLabel={l("Original", "Ảnh gốc")} afterLabel={l("Background removed", "Đã xóa nền")} label={l("Compare original iris with background removed", "So sánh ảnh hoa gốc với ảnh đã xóa nền")} />
          <div className="demo-footer"><span className="status-dot" />{l("Processed on device", "Đã xử lý trên thiết bị")}<span>{l("Drag to compare", "Kéo để so sánh")}</span></div>
        </figure>
      </div>
      <div className="trust-row">
        <div className="container trust-inner">
          <span><ShieldCheck size={19} />{l("100% local processing", "Xử lý hoàn toàn trên thiết bị")}</span>
          <span><UserRoundX size={19} />{l("No account needed", "Không cần tài khoản")}</span>
          <span><BadgeCheck size={19} />{l("Free forever", "Miễn phí mãi mãi")}</span>
        </div>
      </div>
    </section>
    <Directory locale={locale} />
    <section id="features" className="container privacy-section">
      <div className="privacy-panel">
        <div><div className="privacy-icon"><LockKeyhole size={23} /></div><h2>{l("Your images stay yours.", "Ảnh luôn thuộc về bạn.")}</h2><p>{l("DuxImage processes every image in your browser. Your files stay on your device from the moment you open them until you download the result.", "DuxImage xử lý từng ảnh trong trình duyệt. Tệp luôn nằm trên thiết bị từ khi bạn mở ảnh đến lúc tải kết quả.")}</p><Link className="text-link" href={route(locale, "privacy")}>{l("Read our privacy policy", "Đọc chính sách riêng tư")} <ArrowRight size={16} /></Link></div>
        <ul>{[
          l("No image uploads or server-side storage", "Không tải ảnh lên hay lưu trên máy chủ"),
          l("No sign-ups, ads, or subscriptions", "Không tài khoản, quảng cáo hay thuê bao"),
          l("No third-party image-processing APIs", "Không dùng API xử lý ảnh bên thứ ba"),
          l("Offline tools after assets are cached", "Dùng ngoại tuyến sau khi lưu tài nguyên")
        ].map(item => <li key={item}><ShieldCheck size={18} />{item}</li>)}</ul>
      </div>
    </section>
  </>;
}
