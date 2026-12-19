import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { route, type Locale } from "@/i18n/config";
import { Button } from "./ui/button";

const content = {
  about: {
    en: ["About DuxImage", "Free, private & powerful image tools.", [
      ["Built for everyday image work", "DuxImage is a free browser-based toolkit developed by StackDux. Compress photos, prepare images for the web, edit assets, or generate a PDF without creating an account."],
      ["How it works", "Open or drop an image into a tool, adjust your settings, and download your result. Processing uses browser APIs and local WebAssembly. The background remover downloads its model and then runs inference on your device."],
      ["Designed for practical limits", "Large batches and high-resolution images use more memory. DuxImage caps file size, pixel count, and batch size to protect your browser. Compatibility also depends on the codecs available in your browser."]
    ]],
    vi: ["Giới thiệu DuxImage", "Công cụ hình ảnh miễn phí, riêng tư và mạnh mẽ.", [
      ["Dành cho tác vụ hình ảnh hằng ngày", "DuxImage là bộ công cụ miễn phí chạy trong trình duyệt do StackDux phát triển. Bạn có thể nén ảnh, chuẩn bị ảnh cho web, chỉnh sửa hoặc tạo PDF mà không cần tài khoản."],
      ["Cách hoạt động", "Mở hoặc kéo ảnh vào công cụ, chỉnh thiết lập rồi tải kết quả. Công cụ sử dụng API trình duyệt và WebAssembly. Công cụ xóa nền tải mô hình rồi chạy AI trên thiết bị."],
      ["Giới hạn thực tế", "Lô ảnh lớn và ảnh độ phân giải cao cần nhiều bộ nhớ hơn. DuxImage giới hạn dung lượng, số điểm ảnh và số tệp để bảo vệ trình duyệt. Khả năng tương thích cũng tùy codec của trình duyệt."]
    ]]
  },
  privacy: {
    en: ["Privacy Policy", "Image processing takes place on your device.", [
      ["Images and output", "DuxImage processes selected files, pasted images, their metadata, and generated outputs locally. It does not upload them, transfer them to third-party processors, or store them on a server. Downloaded files are saved using your browser."],
      ["Site requests and local storage", "Your browser requests application files and, when you use background removal, AI assets from this site. The host may receive standard connection information such as your IP address and requested asset paths. The site includes no analytics or advertising scripts."],
      ["Storage under your control", "Theme preferences use local storage. Cached site assets and model files may be stored by the service worker or IndexedDB. You can remove them through your browser’s site-data settings. Current images are kept in memory for the open workspace."],
      ["External links", "Links to StackDux, DuxBooth, GitHub, and license sources open services governed by their own policies."]
    ]],
    vi: ["Chính sách riêng tư", "Ảnh được xử lý trên thiết bị của bạn.", [
      ["Ảnh và kết quả", "DuxImage xử lý tệp đã chọn, ảnh đã dán, siêu dữ liệu và kết quả trên thiết bị. Công cụ không tải ảnh lên, chuyển cho bên xử lý thứ ba hay lưu trên máy chủ. Tệp tải xuống được lưu qua trình duyệt."],
      ["Yêu cầu mạng và lưu trữ cục bộ", "Trình duyệt tải tệp ứng dụng và tài nguyên AI từ trang này khi bạn dùng công cụ xóa nền. Máy chủ có thể nhận thông tin kết nối tiêu chuẩn như địa chỉ IP và đường dẫn tài nguyên. Trang không có mã phân tích hoặc quảng cáo."],
      ["Bạn kiểm soát dữ liệu đã lưu", "Tùy chọn giao diện được lưu cục bộ. Tài nguyên và mô hình có thể được lưu qua service worker hoặc IndexedDB. Bạn có thể xóa chúng trong cài đặt dữ liệu trang web của trình duyệt. Ảnh được giữ trong bộ nhớ khi công cụ đang mở."],
      ["Liên kết ngoài", "StackDux, DuxBooth, GitHub và các nguồn giấy phép áp dụng chính sách riêng của từng dịch vụ."]
    ]]
  },
  terms: {
    en: ["Terms of Use", "Terms for using the free DuxImage toolkit.", [
      ["Your files", "Use the tools on images you own or have permission to process. You retain any rights you have in your files and results."],
      ["Tool availability", "DuxImage is provided as available. Results may vary by browser, device, image content, and format. Review output before relying on it, and keep copies of important originals."],
      ["Third-party components", "The application uses third-party fonts, code, and a segmentation model. Their license terms apply to those components."]
    ]],
    vi: ["Điều khoản sử dụng", "Điều khoản khi dùng bộ công cụ DuxImage miễn phí.", [
      ["Tệp của bạn", "Hãy xử lý ảnh bạn sở hữu hoặc có quyền sử dụng. Bạn giữ các quyền đang có đối với tệp và kết quả của mình."],
      ["Khả năng cung cấp", "DuxImage được cung cấp tùy tình trạng hoạt động. Kết quả có thể thay đổi theo trình duyệt, thiết bị, nội dung và định dạng. Hãy xem lại kết quả trước khi sử dụng và giữ bản gốc của tệp quan trọng."],
      ["Thành phần bên thứ ba", "Ứng dụng dùng phông chữ, mã nguồn và mô hình phân đoạn của bên thứ ba. Các giấy phép tương ứng áp dụng cho những thành phần đó."]
    ]]
  },
  licenses: {
    en: ["Open-source licenses", "Third-party components used in DuxImage.", [
      ["U²-Netp", "Apache-2.0 model by Xuebin Qin and coauthors. ONNX distribution from rembg, which is MIT licensed. See the model and redistribution notices below."],
      ["Packages and fonts", "The license inventory includes the browser runtime, UI libraries, codecs, and Geist font. The build includes applicable redistribution notices."]
    ]],
    vi: ["Giấy phép nguồn mở", "Các thành phần bên thứ ba trong DuxImage.", [
      ["U²-Netp", "Mô hình theo giấy phép Apache-2.0 của Xuebin Qin và các đồng tác giả. Bản ONNX từ rembg theo giấy phép MIT. Xem thông báo giấy phép bên dưới."],
      ["Gói phần mềm và phông chữ", "Danh sách giấy phép bao gồm trình chạy trong trình duyệt, thư viện giao diện, codec và phông Geist. Bản dựng chứa thông báo phân phối lại tương ứng."]
    ]]
  }
} as const;

export type InfoPage = keyof typeof content;
export const infoCopy = (slug: InfoPage, locale: Locale) => content[slug][locale];
export function Information({ slug, locale }: { slug: InfoPage; locale: Locale }) {
  const [title, description, items] = infoCopy(slug, locale);
  return <article className="container information">
    <h1>{title}</h1><p className="section-description">{description}</p>
    {items.map(([heading, body]) => <section key={heading}><h2>{heading}</h2><p>{body}</p></section>)}
    {slug === "licenses" ? <ul className="license-links"><li><a href="/models/LICENSE-U2NET.txt">U²-Net Apache-2.0</a></li><li><a href="/models/LICENSE-REMBG.txt">rembg MIT</a></li><li><a href="/models/MODEL-NOTICE.txt">{locale === "vi" ? "Thông báo thay đổi mô hình" : "Model change notice"}</a></li><li><a href="/models/LICENSE-ONNX.txt">ONNX Runtime MIT</a></li><li><a href="/models/ONNX-THIRD-PARTY.txt">{locale === "vi" ? "Thông báo về ONNX Runtime" : "ONNX Runtime notices"}</a></li><li><a href="/third-party-notices.txt">{locale === "vi" ? "Thông báo giấy phép" : "Third-party notices"}</a></li></ul> : <Button asChild variant="outline"><Link href={route(locale, slug === "terms" ? "licenses" : "tools")}>{slug === "terms" ? infoCopy("licenses", locale)[0] : locale === "vi" ? "Khám phá công cụ" : "Explore all tools"}<ArrowRight size={16} /></Link></Button>}
  </article>;
}
