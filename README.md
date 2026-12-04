# EduFlow IT: Quản lý ý tưởng chương trình đào tạo CNTT

> Dự án Stitch: **IT Training Idea Management**

EduFlow IT là nền tảng SaaS dùng để quản lý **vòng đời của ý tưởng chương trình đào tạo Công nghệ Thông tin**. Một ý tưởng đi từ lúc được đề xuất, qua xây dựng đề cương và thẩm định, rồi được phê duyệt và đưa vào triển khai thực tế.

Nền tảng phục vụ đồng thời hai phân khúc:

- **Cá nhân (B2C):** khóa học đại chúng, tự học, bootcamp.
- **Doanh nghiệp (B2B):** gói đào tạo thiết kế riêng theo yêu cầu đối tác, có **luồng phê duyệt chuyên biệt**.

---

## 1. Vấn đề cần giải quyết

- Ý tưởng khóa học hiện nằm rải rác ở nhiều nơi như email, file, chat, nên khó biết ý tưởng nào đang ở giai đoạn nào.
- Gói B2B cần thêm vòng thẩm định của hội đồng chuyên môn và xác nhận của đối tác, nhưng chưa có luồng duyệt minh bạch.
- Ban quản lý thiếu số liệu tổng hợp: có bao nhiêu ý tưởng, tỷ lệ duyệt bao nhiêu, mất bao lâu để duyệt, dự kiến tiếp cận bao nhiêu học viên.

## 2. Người dùng chính

| Vai trò | Nhu cầu |
|---|---|
| Người đề xuất (giảng viên, chuyên gia, nhân viên đào tạo) | Đề xuất nhanh ý tưởng, theo dõi tiến độ xây dựng |
| Hội đồng thẩm định (chuyên môn và kinh doanh) | Chấm điểm, yêu cầu sửa, phê duyệt gói B2B |
| Quản lý / Giám đốc đào tạo | Nắm tổng quan danh mục ý tưởng và hiệu suất chuyển đổi |
| Đối tác doanh nghiệp | Xác nhận đề cương và quy mô đào tạo (gián tiếp, thông qua luồng B2B) |

## 3. Luồng nghiệp vụ

### Trạng thái Kanban

```
Mới đề xuất  →  Đang xây dựng  →  Đã hoàn thiện
                              ↘  Chờ duyệt B2B  (luồng Doanh nghiệp)
```

### Luồng phê duyệt Doanh nghiệp (B2B)

1. **Đề xuất:** người đề xuất gửi hồ sơ, kèm yêu cầu bảo mật hoặc hạ tầng của đối tác.
2. **Thẩm định:** hội đồng chấm điểm chuyên môn (thang 10) và ghi nhận mức đồng thuận của các chuyên gia.
3. **Duyệt B2B:** hội đồng chuyên môn và kinh doanh chọn *Phê duyệt B2B* hoặc *Yêu cầu sửa*.
4. **Triển khai:** chốt thời điểm và hình thức tổ chức (ví dụ: in-house tại doanh nghiệp).

### Tiêu chuẩn thẩm định ý tưởng

- Xác định rõ năng lực đầu ra sau mỗi học phần thực hành.
- Phần thực hành lab chiếm **tối thiểu 60%** tổng thời lượng.
- Hồ sơ Doanh nghiệp phải đính kèm yêu cầu bảo mật hoặc hạ tầng của đối tác.

### Lĩnh vực công nghệ

AI & Data Science · Cloud & DevOps · Bảo mật & An toàn thông tin · Phát triển Web & Mobile. Màn hình Kanban còn có thêm nhãn Data Engineering và QA & Automation.

## 4. Các màn hình đã thiết kế

Cả 4 màn hình đều là HTML cho desktop 1280×1024, xuất từ Stitch và nằm trong [stitch/screens/](stitch/screens/).

### 4.1 Bảng quản lý ý tưởng (Kanban)
[01-kanban-quan-ly-y-tuong.html](stitch/screens/01-kanban-quan-ly-y-tuong.html)

- Bộ lọc phân khúc **Tất cả / Cá nhân / Doanh nghiệp** và nút *Tạo ý tưởng*.
- Ba cột *Mới đề xuất*, *Đang xây dựng* và *Chờ duyệt B2B*.
- Mỗi thẻ ý tưởng có nhãn lĩnh vực, mô tả ngắn, phân khúc, % hoàn thiện, số tệp đính kèm và số bình luận.
- Panel bên phải hiển thị:
  - mức đạt chuẩn duyệt của khối B2B;
  - số ý tưởng: tổng số, đã duyệt, đang soạn, chờ B2B;
  - lịch họp Hội đồng thẩm định.

### 4.2 Chi tiết & Duyệt ý tưởng B2B
[02-chi-tiet-duyet-y-tuong-b2b.html](stitch/screens/02-chi-tiet-duyet-y-tuong-b2b.html)

- Mã ý tưởng (ví dụ `IDEA-204`), trạng thái, tiêu đề và mô tả.
- Stepper 4 bước của luồng phê duyệt B2B.
- Khung đề cương đề xuất: danh sách học phần, thời lượng và lab thực hành.
- Khối **Quyết định phê duyệt** gồm đối tác yêu cầu, quy mô học viên, hình thức, ghi chú thẩm định, hai nút *Yêu cầu sửa* / *Phê duyệt B2B*, điểm chuyên môn, mức đồng thuận và người thẩm định.

### 4.3 Form đề xuất ý tưởng mới
[03-form-de-xuat-y-tuong.html](stitch/screens/03-form-de-xuat-y-tuong.html)

- Chọn phân khúc Cá nhân (B2C) hoặc Doanh nghiệp (B2B). Chọn B2B sẽ kích hoạt luồng duyệt riêng.
- Các trường: tên chương trình, lĩnh vực công nghệ, tên doanh nghiệp/đối tác, thời lượng dự kiến (giờ), mục tiêu đầu ra và đề cương sơ bộ.
- Hai nút *Lưu nháp* / *Gửi đề xuất duyệt*, kèm panel nhắc **Tiêu chuẩn thẩm định**.

### 4.4 Tổng quan & Báo cáo đào tạo
[04-tong-quan-bao-cao-dao-tao.html](stitch/screens/04-tong-quan-bao-cao-dao-tao.html)

- Các chỉ số KPI:
  - tổng ý tưởng đang quản lý;
  - tỷ lệ duyệt gói Doanh nghiệp;
  - thời gian duyệt trung bình;
  - số học viên dự kiến tiếp cận.
- Phân bổ ý tưởng theo lĩnh vực CNTT.
- Bảng **Hàng đợi duyệt B2B** với các cột chương trình, đối tác, trạng thái và số học viên.

> Tên đối tác, số liệu và nhân sự xuất hiện trong các màn hình là **dữ liệu mẫu** để minh họa.

## 5. Design system

Toàn bộ design system nằm trong [stitch/design-system/](stitch/design-system/). Tài liệu đầy đủ ở [DESIGN.md](stitch/design-system/DESIGN.md) và cấu hình token ở [manifest.json](stitch/design-system/manifest.json).

- **Phong cách:** Corporate / Modern SaaS. Bố cục Kanban tinh gọn, thanh điều hướng dọc màu chàm đậm, vùng làm việc nền xám nhạt và thẻ màu trắng.
- **Màu chính:**

| Token | Mã màu | Vai trò |
|---|---|---|
| `primary` | `#4600C0` | Hành động chính |
| `primary-container` / `rail-active` | `#5E2CE0` | Trạng thái đang chọn |
| `rail` | `#1D0E5D` | Thanh điều hướng |
| `background` | `#F5F6FA` | Nền vùng làm việc |
| `accent-orange` | `#EA580C` | Điểm nhấn phụ |

- **Nhãn lĩnh vực:** dùng 5 cặp màu pastel (blue, amber, violet, rose, emerald).
- **Giọng văn:** chuyên nghiệp, súc tích, viết hoa kiểu sentence case. Nhãn nút bắt đầu bằng động từ (*Tạo ý tưởng*, *Gửi duyệt B2B*, *Xuất báo cáo*). Số liệu dùng `tabular-nums`, ngày ghi theo dạng `DD/MM/YYYY`.
- **Thuật ngữ thống nhất:** gọi là "Ý tưởng", không gọi là "Dự án" hay "Ticket". Hai phân khúc là "Cá nhân" và "Doanh nghiệp".

## 6. Cấu trúc thư mục

```
first-claude/
├── README.md
└── stitch/
    ├── design-system/
    │   ├── DESIGN.md            # Tài liệu design system (tiếng Việt)
    │   ├── manifest.json        # Token / cấu hình chi tiết
    │   └── design-system.json   # Dữ liệu gốc từ Stitch
    └── screens/
        ├── 01-kanban-quan-ly-y-tuong.html
        ├── 02-chi-tiet-duyet-y-tuong-b2b.html
        ├── 03-form-de-xuat-y-tuong.html
        └── 04-tong-quan-bao-cao-dao-tao.html
```

## 7. Hướng phát triển gợi ý

- Thiết kế bổ sung các màn hình: lịch họp Hội đồng thẩm định, quản lý đối tác doanh nghiệp, phân quyền người dùng.
- Định nghĩa mô hình dữ liệu cho Ý tưởng, Học phần, Đối tác, Phiếu thẩm định và Lịch sử trạng thái.
- Xây dựng frontend từ các màn hình Stitch, dùng token trong `manifest.json`.
- Bổ sung thông báo (email, trong ứng dụng) khi ý tưởng chuyển trạng thái hoặc khi hội đồng yêu cầu sửa.
