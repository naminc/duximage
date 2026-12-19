import { Aperture, ArrowLeftRight, Crop, FileText, Fingerprint, Maximize, Palette, ScanLine, SlidersHorizontal, Stamp } from "lucide-react";
import type { Locale } from "@/i18n/config";

export const categories = {
  optimize: { en: "Optimize", vi: "Tối ưu" },
  convert: { en: "Convert", vi: "Chuyển đổi" },
  edit: { en: "Edit", vi: "Chỉnh sửa" },
  ai: { en: "AI Tools", vi: "Công cụ AI" },
  privacy: { en: "Privacy", vi: "Quyền riêng tư" },
  utilities: { en: "Utilities", vi: "Tiện ích" }
};
export type Category = keyof typeof categories;

export const tools = [
  { id: "compress", category: "optimize", icon: ScanLine, color: "violet", live: true, batch: true,
    en: ["Image Compressor", "Reduce file size with adjustable quality or a target size.", "Free online image compressor for JPEG, PNG, and WebP. Adjust quality or aim for a file size, then compare results before downloading.", "Can I compress to an exact file size?", "Target mode searches for the best available quality under your limit. If the original dimensions or lossless PNG prevent that, DuxImage reports the smallest result it found."],
    vi: ["Nén ảnh", "Giảm dung lượng ảnh bằng chất lượng hoặc dung lượng đích.", "Nén ảnh JPEG, PNG và WebP trực tuyến miễn phí. Điều chỉnh chất lượng hoặc dung lượng đích rồi xem kết quả trước khi tải xuống.", "Có thể nén đúng dung lượng mong muốn không?", "Công cụ tìm mức chất lượng cao nhất dưới giới hạn. Nếu kích thước hiện tại hoặc PNG không mất dữ liệu khiến việc đó bất khả thi, kết quả nhỏ nhất sẽ được hiển thị."] },
  { id: "remove-background", category: "ai", icon: Aperture, color: "pink", live: true, batch: true,
    en: ["AI Background Remover", "Cut out your subject and swap backgrounds with on-device AI.", "Remove image backgrounds for free with on-device AI. Export a transparent cutout or replace the background with a color, gradient, or image.", "Do my images go to an AI service?", "The browser downloads the model on first use and runs inference on your device. Images remain local. Fine details and multiple subjects can be challenging for the small model."],
    vi: ["Xóa nền bằng AI", "Tách chủ thể và thay nền bằng AI chạy trên thiết bị.", "Xóa nền ảnh miễn phí với AI chạy trên thiết bị. Tải ảnh nền trong suốt hoặc thay nền bằng màu, dải màu hay ảnh khác.", "Ảnh có được gửi đến dịch vụ AI không?", "Trình duyệt tải mô hình ở lần sử dụng đầu tiên và xử lý trên thiết bị. Ảnh luôn ở máy bạn. Chi tiết nhỏ hoặc ảnh có nhiều chủ thể có thể khó xử lý."] },
  { id: "convert", category: "convert", icon: ArrowLeftRight, color: "blue", live: true, batch: true,
    en: ["Image Converter", "Switch between JPEG, PNG, WebP, AVIF, BMP, and GIF.", "Convert images to WebP, AVIF, PNG, JPEG, BMP, or GIF locally. Process multiple files with one set of conversion settings.", "What happens to animated images and HEIC files?", "Animated images produce a single frame. HEIC input requires native decoding in your browser. HEIC export is unavailable."],
    vi: ["Chuyển đổi định dạng ảnh", "Đổi giữa JPEG, PNG, WebP, AVIF, BMP và GIF.", "Chuyển ảnh sang WebP, AVIF, PNG, JPEG, BMP hoặc GIF ngay trên thiết bị. Áp dụng cùng thiết lập cho nhiều ảnh.", "Ảnh động và HEIC được xử lý thế nào?", "Ảnh động chỉ xuất một khung hình. Ảnh HEIC yêu cầu trình duyệt có bộ giải mã gốc. Công cụ chưa xuất được HEIC."] },
  { id: "resize", category: "edit", icon: Maximize, color: "green", live: true, batch: true,
    en: ["Image Resizer", "Resize by pixels, percentage, or a social media preset.", "Resize images online by pixels or percentage. Lock the aspect ratio, prevent upscaling, or use common social media sizes.", "How does aspect-ratio lock work for batches?", "Each image fits within the selected bounds using its own aspect ratio. Turn off the lock to apply exact dimensions or choose a preset."],
    vi: ["Đổi kích thước ảnh", "Đổi kích thước theo pixel, phần trăm hoặc mẫu mạng xã hội.", "Đổi kích thước ảnh theo pixel hoặc phần trăm. Khóa tỷ lệ, tránh phóng to hoặc chọn kích thước mạng xã hội.", "Khóa tỷ lệ hoạt động thế nào khi xử lý nhiều ảnh?", "Mỗi ảnh giữ tỷ lệ riêng và nằm trong kích thước đã chọn. Tắt khóa để dùng kích thước chính xác hoặc chọn mẫu."] },
  { id: "crop", category: "edit", icon: Crop, color: "violet", live: true, batch: false,
    en: ["Image Cropper", "Frame your image precisely with crop, rotate, and flip.", "Crop images with an interactive selection, custom aspect ratios, rotation, and flipping. Preview the framing as you work.", "Can I crop to a fixed aspect ratio?", "Yes. Choose 1:1, 4:3, 16:9, 9:16, or 3:2, or switch to freeform for independent width and height."],
    vi: ["Cắt ảnh", "Căn khung chính xác với các thao tác cắt, xoay và lật.", "Cắt ảnh bằng vùng chọn tương tác, tỷ lệ tùy chỉnh và công cụ xoay hoặc lật. Xem trước khung ảnh khi chỉnh.", "Có thể cắt ảnh theo tỷ lệ cố định không?", "Có. Chọn 1:1, 4:3, 16:9, 9:16 hoặc 3:2, hoặc cắt tự do để đặt chiều rộng và chiều cao độc lập."] },
  { id: "watermark", category: "edit", icon: Stamp, color: "orange", live: true, batch: true,
    en: ["Image Watermark", "Add a text or image watermark to one image or a batch.", "Add a text watermark or your own logo to photos. Set the opacity, size, rotation, and placement or repeat the mark across the image.", "Can I add a transparent logo?", "Yes. Use a PNG or another supported image with transparency as the watermark to preserve the edges of your logo."],
    vi: ["Chèn hình mờ", "Thêm hình mờ bằng chữ hoặc ảnh cho một hay nhiều ảnh.", "Chèn tên hoặc logo lên ảnh. Chỉnh độ đậm, kích cỡ, góc xoay và vị trí hoặc lặp hình mờ trên toàn ảnh.", "Có thể chèn logo trong suốt không?", "Có. Dùng PNG hoặc định dạng ảnh hỗ trợ trong suốt để giữ nguyên đường viền của logo."] },
  { id: "remove-metadata", category: "privacy", icon: Fingerprint, color: "green", live: true, batch: true,
    en: ["Metadata Remover", "Inspect EXIF and remove location, camera, and other metadata.", "Inspect image metadata and remove EXIF GPS coordinates, camera details, dates, and embedded metadata by re-encoding a clean copy.", "What information may remain?", "The new file includes technical information added by its encoder. Any identifying details visible in the image itself remain in the pixels."],
    vi: ["Xóa siêu dữ liệu ảnh", "Xem EXIF và loại bỏ vị trí, máy ảnh và thông tin khác.", "Kiểm tra siêu dữ liệu ảnh và loại bỏ tọa độ GPS, thông tin máy ảnh, ngày chụp và dữ liệu nhúng bằng cách mã hóa lại ảnh.", "Thông tin nào có thể còn lại?", "Tệp mới chứa thông tin kỹ thuật do bộ mã hóa tạo. Chi tiết nhận diện nhìn thấy trong ảnh vẫn nằm trong điểm ảnh."] },
  { id: "filters", category: "edit", icon: SlidersHorizontal, color: "pink", live: true, batch: false,
    en: ["Image Filters", "Fine-tune light, color, and texture with live previews.", "Adjust brightness, contrast, saturation, exposure, temperature, grayscale, sepia, and blur with an interactive preview.", "Can I undo a filter adjustment?", "Use Undo and Redo to move through recent settings. Reset brings every adjustment back to its starting value."],
    vi: ["Bộ lọc ảnh", "Tinh chỉnh ánh sáng, màu sắc và độ mờ với bản xem trước.", "Chỉnh độ sáng, tương phản, độ bão hòa, phơi sáng, nhiệt độ màu, thang xám, nâu cổ và độ mờ ngay khi xem trước.", "Có thể hoàn tác khi chỉnh bộ lọc không?", "Dùng Hoàn tác và Làm lại để xem lại các thiết lập gần đây. Đặt lại sẽ đưa mọi thông số về giá trị ban đầu."] },
  { id: "image-to-pdf", category: "utilities", icon: FileText, color: "orange", live: true, batch: true,
    en: ["Image to PDF", "Combine images into one PDF with control over page layout.", "Turn images into a PDF on your device. Reorder photos and choose the paper size, orientation, and margins.", "How are images placed in the PDF?", "Each image appears on its own page and is centered within the margins. Its aspect ratio is preserved."],
    vi: ["Ảnh sang PDF", "Gộp ảnh thành một tệp PDF có bố cục tùy chỉnh.", "Chuyển ảnh thành PDF trên thiết bị của bạn. Sắp xếp lại ảnh rồi chọn khổ giấy, hướng trang và lề.", "Ảnh được đặt thế nào trong PDF?", "Mỗi ảnh nằm trên một trang và được căn giữa trong lề. Tỷ lệ ảnh được giữ nguyên."] },
  { id: "color-palette", category: "utilities", icon: Palette, color: "blue", live: true, batch: false,
    en: ["Color Palette Extractor", "Find dominant colors and export palettes for your projects.", "Extract dominant colors from an image and copy HEX, RGB, or HSL values. Save your palette as CSS variables or JSON.", "Can I change the number of colors?", "Yes. Choose from three to twelve colors and regenerate the palette. Transparent pixels are excluded from sampling."],
    vi: ["Trích xuất bảng màu", "Tìm màu chủ đạo và xuất bảng màu cho dự án.", "Trích xuất màu chủ đạo trong ảnh và sao chép mã HEX, RGB hoặc HSL. Lưu bảng màu dưới dạng biến CSS hoặc JSON.", "Có thể đổi số lượng màu không?", "Có. Chọn từ ba đến mười hai màu và tạo lại bảng màu. Điểm ảnh trong suốt không được lấy mẫu."] }
] as const;

export const activeTools = tools.filter(tool => tool.live);
export type Tool = (typeof tools)[number];
export type ToolId = Tool["id"];
export const information = ["tools", "about", "privacy", "terms", "licenses"] as const;
export const slugs = ["", ...information, ...activeTools.map(tool => tool.id)];
export function toolCopy(tool: Tool, locale: Locale) {
  const [name, summary, description, question, answer] = tool[locale];
  return { name, summary, description, question, answer };
}
