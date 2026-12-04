---
name: "EduFlow IT Design System"
description: "Hệ thống thiết kế SaaS hiện đại dành cho nền tảng quản lý ý tưởng chương trình đào tạo CNTT cho Cá nhân và Doanh nghiệp, lấy cảm hứng từ bố cục Kanban tinh gọn với thanh điều hướng chàm đậm."
---

## Overview

EduFlow IT là nền tảng quản lý vòng đời ý tưởng chương trình đào tạo Công nghệ Thông tin, phục vụ đồng thời hai phân khúc: **Cá nhân (B2C)** và **Doanh nghiệp (B2B)** với luồng phê duyệt chuyên biệt cho các gói đào tạo doanh nghiệp.

Phong cách thiết kế theo hướng **Corporate / Modern SaaS**:
- **Nhân cách thương hiệu:** Tin cậy, mạch lạc, có cấu trúc rõ ràng nhưng vẫn trẻ trung và giàu năng lượng sáng tạo.
- **Cảm xúc mang lại:** Sự tập trung và kiểm soát tiến độ tức thì thông qua cấu trúc cột Kanban, các thẻ nội dung thoáng đãng, thanh tiến độ trực quan và bảng tổng hợp chỉ số bên phải.
- **Ngôn ngữ thị giác:** Thanh điều hướng dọc màu chàm đậm (`rail`) tạo điểm tựa vững chắc bên trái, đối lập với không gian làm việc nền trắng xám dịu (`surface`) và các thẻ trắng tinh khiết (`surface-container-lowest`).

## Colors

Bảng màu sử dụng sắc tím điện tử (`primary`) làm điểm nhấn hành động chính, kết hợp với thanh điều hướng chàm đậm (`rail`) và các nhãn phân loại màu pastel dịu mắt để phân biệt nhanh lĩnh vực đào tạo (AI/Data, Cloud/DevOps, Web/Mobile, Bảo mật, Doanh nghiệp).

- **Primary & Rail:** Tím đậm chuẩn WCAG AA cho nút CTA, vòng tròn tiến độ và thanh trạng thái; Chàm đậm cho thanh điều hướng trái.
- **Category Tags:** Các cặp màu nền pastel và chữ đậm tương phản cao (>= 4.5:1) giúp nhận diện chủ đề khóa học ngay lập tức mà không gây rối mắt.
- **Status & Enterprise:** Màu cam ấm (`tertiary`) dành riêng cho các điểm nhấn khối Doanh nghiệp và trạng thái chờ duyệt.

```yaml
colors:
  rail: "#1D0E5D"
  on-rail: "#FFFFFF"
  rail-active: "#5E2CE0"
  accent-orange: "#EA580C"
  tag-blue: "#EBF3FE"
  on-tag-blue: "#1D4ED8"
  tag-amber: "#FFF3E6"
  on-tag-amber: "#B45309"
  tag-violet: "#F1ECFE"
  on-tag-violet: "#5B21B6"
  tag-rose: "#FCEBF6"
  on-tag-rose: "#BE185D"
  tag-emerald: "#ECFDF5"
  on-tag-emerald: "#047857"
  success: "#15803D"
  on-success: "#FFFFFF"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  light:
    primary: "#4600C0"
    on-primary: "#FFFFFF"
    primary-container: "#5E2CE0"
    on-primary-container: "#FFFFFF"
    secondary: "#6352A0"
    on-secondary: "#FFFFFF"
    secondary-container: "#E7DEFF"
    on-secondary-container: "#34226F"
    tertiary: "#9A3412"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#FFEDE6"
    on-tertiary-container: "#7C2E00"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F5F6FA"
    on-background: "#1C1A24"
    surface: "#F5F6FA"
    surface-dim: "#E4E2F0"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F8F7FC"
    surface-container: "#F0EFF8"
    surface-container-high: "#E8E6F4"
    surface-container-highest: "#DFDCEE"
    on-surface: "#1C1A24"
    surface-variant: "#E6DFF5"
    on-surface-variant: "#494455"
    outline: "#7A7487"
    outline-variant: "#CAC3D8"
    inverse-surface: "#322F39"
    inverse-on-surface: "#F5EEFD"
    inverse-primary: "#CCBEFF"
    shadow: "#1D0E5D"
    scrim: "#000000"
  dark:
    primary: "#CCBEFF"
    on-primary: "#350097"
    primary-container: "#5E2CE0"
    on-primary-container: "#FFFFFF"
    secondary: "#CCBEFF"
    on-secondary: "#34226F"
    secondary-container: "#4B3A87"
    on-secondary-container: "#E7DEFF"
    tertiary: "#FFB695"
    on-tertiary: "#571F00"
    tertiary-container: "#963A00"
    on-tertiary-container: "#FFEDE6"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#14121C"
    on-background: "#E6E0EE"
    surface: "#14121C"
    surface-dim: "#14121C"
    surface-bright: "#3A3842"
    surface-container-lowest: "#0F0D16"
    surface-container-low: "#1C1A24"
    surface-container: "#211E28"
    surface-container-high: "#2B2833"
    surface-container-highest: "#36333E"
    on-surface: "#E6E0EE"
    surface-variant: "#494455"
    on-surface-variant: "#CAC3D8"
    outline: "#948EA1"
    outline-variant: "#494455"
    inverse-surface: "#E6E0EE"
    inverse-on-surface: "#322F39"
    inverse-primary: "#6536E7"
    shadow: "#000000"
    scrim: "#000000"
```

## Typography

Hệ thống sử dụng bộ 3 font Google Fonts hỗ trợ đầy đủ dấu tiếng Việt và tối ưu cho giao diện quản trị dữ liệu:
- **Headline (`Mulish`):** Hình khối hiện đại, cân đối, tạo điểm nhấn rõ ràng cho tiêu đề trang, tiêu đề cột Kanban và các chỉ số lớn.
- **Body (`Instrument Sans`):** Neo-grotesque sắc nét, dễ đọc ở kích thước nhỏ trên thẻ ý tưởng, mô tả khóa học và bảng đánh giá.
- **Mono (`Spline Sans Mono`):** Dùng cho mã ý tưởng (`IDEA-204`), thời lượng đào tạo và các chỉ số kỹ thuật.

Mọi số liệu phần trăm, số lượng ý tưởng, ngày tháng đều áp dụng `tabular-nums` để thẳng hàng tuyệt đối.

```yaml
typography:
  display-lg:
    fontFamily: "Mulish"
    fontSize: 36px
    fontWeight: 800
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Mulish"
    fontSize: 28px
    fontWeight: 800
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Mulish"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Mulish"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.15px
  headline-sm:
    fontFamily: "Mulish"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  title-sm:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.1px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Bố cục Desktop (1280px+) tuân theo cấu trúc 3 vùng cố định đặc trưng:
1. **Thanh điều hướng trái (`rail`):** Cố định chiều rộng `72px`, bo góc ngoài bên trái, chứa logo và các icon điều hướng chính.
2. **Vùng làm việc trung tâm:** Thanh tìm kiếm & tài khoản ở trên (`64px`), bên dưới là bảng làm việc chính (Kanban 3 cột, chi tiết ý tưởng, form hoặc báo cáo).
3. **Bảng phụ bên phải (`300px` - `320px`):** Chứa bộ lọc không gian làm việc (Cá nhân / Doanh nghiệp), biểu đồ tiến độ tổng thể, lưới 2x2 chỉ số nhanh và lịch trình/thông báo nội bộ.

Trên màn hình nhỏ hơn (`< 1024px`), bảng phụ bên phải xếp xuống dưới vùng trung tâm, lưới Kanban chuyển về 1 cột và thanh điều hướng trái thu gọn thành menu đóng mở. Hệ thống sử dụng bước cơ sở `4px` và `8px`.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Hệ thống ưu tiên **phân tầng sắc độ (tonal layering)** kết hợp **đổ bóng khuếch tán nhẹ (ambient shadow)** mang sắc chàm:
- Nền tổng thể dùng `surface` (`#F5F6FA`), các vùng chứa lớn dùng `surface-container-low` hoặc `surface-container-lowest` (`#FFFFFF`).
- Thẻ Kanban và widget bên phải dùng nền trắng tinh khiết với bóng mờ rất nhẹ (`shadow-sm` / `0 6px 24px rgba(29, 14, 93, 0.04)`) thay vì viền đậm.
- Chỉ thẻ đang được kéo hoặc chọn nổi bật (`drag-elevated`) mới có độ nghiêng nhẹ và bóng rõ hơn để tạo cảm giác tương tác trực tiếp.

## Shapes

Ngôn ngữ hình khối mềm mại, thân thiện với các góc bo tròn lớn cho khung ứng dụng và thẻ nội dung, kết hợp bo tròn hoàn toàn (`full`) cho nút CTA chính, thanh tìm kiếm, avatar và nhãn phân loại.

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 14px
  lg: 20px
  xl: 28px
  full: 9999px
```

## Motion & Micro-interaction

Chuyển động nhanh, dứt khoát, tôn trọng `prefers-reduced-motion` và chỉ animate `transform`, `opacity`, `color`:
- Phản hồi hover/click trên nút và thẻ diễn ra trong `120ms`.
- Mở modal, drawer hoặc chuyển tab diễn ra trong `240ms` với đường cong giảm tốc mượt mà.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Giọng văn:** Chuyên nghiệp, súc tích, hướng hành động. Tránh từ ngữ hoa mỹ rườm rà.
- **Viết hoa:** Sentence case cho tiêu đề thẻ, nút bấm, nhãn cột và menu (ví dụ: *"Đề xuất ý tưởng"*, *"Chờ duyệt doanh nghiệp"*).
- **Thuật ngữ nhất quán:**
  - Dùng **"Ý tưởng"** (không dùng lẫn lộn với "Dự án" hay "Ticket").
  - Phân khúc đối tượng: **"Cá nhân"** và **"Doanh nghiệp"**.
  - Trạng thái Kanban: **"Mới đề xuất"**, **"Đang xây dựng"**, **"Đã hoàn thiện"** (hoặc **"Chờ duyệt B2B"** trong luồng doanh nghiệp).
- **Nhãn nút:** Luôn bắt đầu bằng động từ chỉ kết quả (*"Tạo ý tưởng"*, *"Gửi duyệt B2B"*, *"Xuất báo cáo"*).
- **Số liệu:** Luôn dùng `tabular-nums`, định dạng ngày `DD/MM/YYYY` hoặc thứ ngày tiếng Việt rõ ràng.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
