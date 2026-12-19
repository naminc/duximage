import type { ToolId } from "@/features/tools";
import type { ErrorCode } from "@/lib/contracts";

export const actions: Record<ToolId, [string, string]> = {
  compress: ["Compress images", "Nén ảnh"], convert: ["Convert images", "Chuyển đổi ảnh"], resize: ["Resize images", "Đổi kích thước ảnh"], crop: ["Crop image", "Cắt ảnh"], filters: ["Apply filters", "Áp dụng bộ lọc"], watermark: ["Apply watermark", "Chèn hình mờ"], "remove-background": ["Remove background", "Xóa nền"], "remove-metadata": ["Remove metadata", "Xóa siêu dữ liệu"], "image-to-pdf": ["Create PDF", "Tạo PDF"], "color-palette": ["Extract colors", "Trích xuất màu"]
};

export const errors: Record<ErrorCode, [string, string]> = {
  invalid: ["This file has an unsupported or invalid image header. Choose a supported raster image.", "Tệp có định dạng không hỗ trợ hoặc phần đầu ảnh không hợp lệ. Hãy chọn ảnh raster được hỗ trợ."],
  size: ["This image or batch exceeds the device safety limits. Try fewer or smaller images.", "Ảnh hoặc lô ảnh vượt quá giới hạn an toàn. Hãy thử ít ảnh hoặc ảnh nhỏ hơn."],
  decode: ["This image could not be decoded. The file may be damaged or use a codec your browser does not support.", "Không thể giải mã ảnh. Tệp có thể bị hỏng hoặc trình duyệt chưa hỗ trợ bộ giải mã."],
  encoder: ["This browser could not encode the selected output format. Try PNG or JPEG.", "Trình duyệt không mã hóa được định dạng đã chọn. Hãy thử PNG hoặc JPEG."],
  "missing-overlay": ["Choose a replacement or watermark image before processing.", "Chọn ảnh nền hoặc ảnh hình mờ trước khi xử lý."],
  "missing-text": ["Enter text for the watermark before processing.", "Nhập nội dung hình mờ trước khi xử lý."],
  canvas: ["This browser could not initialize an image canvas.", "Trình duyệt không khởi tạo được canvas xử lý ảnh."],
  memory: ["This task exceeded available memory. Try fewer images, smaller dimensions, or a different output format.", "Tác vụ vượt quá bộ nhớ khả dụng. Hãy thử ít ảnh, kích thước nhỏ hơn hoặc định dạng xuất khác."],
  ai: ["The local model or runtime could not start. Check your connection for the first run, or try a smaller image.", "Không thể chạy mô hình trên thiết bị. Hãy kiểm tra kết nối ở lần đầu hoặc thử ảnh nhỏ hơn."],
  cancelled: ["Processing cancelled.", "Đã hủy xử lý."],
  clipboard: ["Clipboard access was unavailable. You can select and copy the displayed value.", "Không thể truy cập bảng nhớ tạm. Bạn có thể chọn và sao chép giá trị hiển thị."]
};
