# EduFlow IT · Phase 1

Nền tảng quản lý ý tưởng chương trình đào tạo CNTT. Một ý tưởng đi qua các bước: đề xuất → xây dựng → hội đồng thẩm định → phê duyệt (gói Doanh nghiệp có thêm bước duyệt B2B) → triển khai.

Ý tưởng sản phẩm xem ở [../README.md](../README.md). Thiết kế gốc từ Stitch nằm trong [../stitch/](../stitch/).

## Phase 1 gồm những gì

| Khu vực | Tính năng |
|---|---|
| **Đăng nhập** | Google OAuth và Email magic link (Supabase Auth). Tài khoản đầu tiên tự động thành Admin. |
| **Bảng ý tưởng** `/ideas` | Kanban kéo thả, kiểm tra quyền và điều kiện ở server; thả sai thì thẻ bật về chỗ cũ kèm lý do. Lọc theo phân khúc, lĩnh vực và người phụ trách. Tìm kiếm. Chỉ số nhanh. Cập nhật realtime khi dùng Supabase. |
| **Đề xuất mới** `/ideas/new` | Chọn B2C/B2B (B2B thì gắn đối tác). Soạn học phần. Tính tỷ lệ lab. Checklist % hoàn thiện. Cảnh báo trùng tên. Tự lưu nháp. |
| **Chi tiết ý tưởng** `/ideas/[code]` | Stepper theo luồng. Đề cương. Phân công hội đồng. Scorecard 5 tiêu chí có trọng số. Khối quyết định. Duyệt B2B với 3 xác nhận (chuyên môn, kinh doanh, đối tác). Bình luận có @nhắc tên. Tệp đính kèm. Lịch sử trạng thái. |
| **Việc cần duyệt** `/reviews` | Hàng đợi riêng cho từng vai trò: chờ chấm điểm, sơ duyệt, phân công, ra quyết định, xác nhận B2B, ý tưởng của tôi. Việc quá hạn lên đầu. |
| **Báo cáo** `/reports` | Các KPI: tổng ý tưởng, tỷ lệ duyệt B2B, thời gian duyệt trung bình, số học viên. Phân bổ theo lĩnh vực. Phễu chuyển đổi. Xu hướng 6 tháng. Hàng đợi B2B. Xuất Excel (3 sheet) và PDF (in từ trình duyệt). |
| **Thông báo** | Chuông trong app (realtime) và email qua Resend cho các sự kiện: được phân công, cần sửa, đã duyệt, được nhắc tên. |

Quy tắc nghiệp vụ nằm trong [lib/workflow.ts](lib/workflow.ts) và được thực thi ở server ([lib/services.ts](lib/services.ts)). RLS trong Postgres là lớp bảo vệ thứ hai.

| Quy tắc | Giá trị |
|---|---|
| Điều kiện gửi thẩm định | Có ít nhất 1 học phần, lab ≥ 60%. Gói B2B phải có đối tác và tệp đính kèm. |
| Số chuyên gia tối thiểu | B2C: 2 · B2B: 3 |
| Điều kiện đạt | Điểm TB ≥ 7.0/10 **và** ≥ 2/3 chuyên gia đồng ý |
| Gói Doanh nghiệp | Phải qua bước "Chờ duyệt B2B" và đủ 3 xác nhận |

## Chạy thử nhanh (chế độ demo)

Không cần Supabase. Dữ liệu mẫu nằm trong bộ nhớ, menu người dùng có nút đổi vai trò.

```bash
npm install
npm run dev          # http://localhost:3000
```

Ở trang đăng nhập, chọn một người dùng demo:

| Người dùng | Vai trò |
|---|---|
| Minh Tuấn | Quản lý |
| Quốc Hoàng, Hải An, Ngọc Mai | Chuyên gia |
| Thảo Linh | Người đề xuất |
| Đăng Khoa | Kinh doanh B2B |
| Quản trị hệ thống | Admin |

Dữ liệu demo mất khi khởi động lại server. Tệp đính kèm chỉ lưu thông tin, không lưu nội dung.

## Cài đặt với Supabase

1. **Tạo project Supabase.** Mở SQL Editor và chạy lần lượt:
   - [supabase/migrations/20261204000000_init.sql](supabase/migrations/20261204000000_init.sql): tạo bảng, RLS, trigger tạo profile, bucket `attachments` và realtime;
   - [supabase/seed.sql](supabase/seed.sql): lĩnh vực, tiêu chí chấm, đối tác mẫu.
2. **Bật đăng nhập.** Vào Authentication → Providers:
   - bật **Email** (magic link);
   - bật **Google**, nhập Client ID/Secret lấy từ Google Cloud Console → Credentials → OAuth client (Web). Authorized redirect URI là `https://<project>.supabase.co/auth/v1/callback`.
3. **Khai báo URL.** Vào Authentication → URL Configuration:
   - Site URL: domain của app;
   - Redirect URLs: thêm `http://localhost:3000/auth/callback` và `https://<domain>/auth/callback`.
4. **Cấu hình biến môi trường.** Chạy `cp .env.example .env.local` rồi điền các giá trị. `SUPABASE_SERVICE_ROLE_KEY` chỉ dùng phía server, **không commit**.
5. Chạy `npm run dev` và đăng nhập. **Tài khoản đầu tiên là Admin.** Vai trò của người khác hiện đổi trực tiếp trong bảng `profiles`; trang Quản trị sẽ có ở Phase 2.

## Deploy lên Vercel

1. Đẩy code lên GitHub, rồi Import project trên Vercel (Framework: Next.js).
2. Khai báo các biến trong `.env.example` ở Settings → Environment Variables.
3. Thêm domain Vercel vào Redirect URLs của Supabase (bước 3 ở trên).
4. Email: xác minh domain trên Resend, rồi đặt `RESEND_API_KEY` và `EMAIL_FROM`. Nếu chưa có key, email chỉ được ghi log (tiêu đề và số người nhận).

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy môi trường phát triển |
| `npm run build` / `npm start` | Build và chạy bản production |
| `npm run lint` · `npm run typecheck` | ESLint và TypeScript |
| `npm test` | Vitest: luồng duyệt, chấm điểm, hàng đợi, báo cáo |

## Công nghệ

- **Nền tảng:** Next.js 16 (App Router, Cache Components), React 19, TypeScript.
- **Giao diện:** Tailwind CSS v4 (token theo DESIGN.md), shadcn/ui (Radix).
- **Thư viện chức năng:** dnd-kit, react-hook-form + zod, Recharts, sonner, date-fns, exceljs.
- **Dịch vụ:** Supabase (Postgres, Auth, Storage, Realtime), Resend, Vercel.

```
app/(app)/        các trang sau đăng nhập: ideas, reviews, reports
app/actions/      Server Actions
app/api/          xuất Excel, tải tệp đính kèm
components/       ds.tsx (design system), shell, kanban, idea, report, ui (shadcn)
lib/workflow.ts   quy tắc nghiệp vụ (hàm thuần)
lib/services.ts   thao tác nghiệp vụ, kiểm quyền, thông báo
lib/repo/         truy cập dữ liệu: supabase.ts | demo.ts (cùng interface)
supabase/         migration + seed
tests/            unit test
```

## Phase 2: chưa làm

| Hạng mục | Ghi chú |
|---|---|
| **Lịch họp hội đồng** `/meetings` | Tạo cuộc họp, gắn ý tưởng, mời người tham dự, email mời. Server action `createMeetingAction` và bảng DB đã có, còn thiếu giao diện. |
| **Nhắc lịch họp** | Vercel Cron `/api/cron/reminders` gửi email trước 1 ngày. |
| **Đối tác doanh nghiệp** `/partners` | Danh sách đối tác và các ý tưởng liên quan, form thêm/sửa. Action `savePartnerAction` đã có. |
| **Link xác nhận cho đối tác** `/confirm/[token]` | Trang công khai để đối tác xem đề cương và xác nhận. Action và token đã có; nút tạo link đang tắt bằng cờ `PARTNER_LINK_ENABLED` trong [components/idea/b2b-panel.tsx](components/idea/b2b-panel.tsx). Hiện sales ghi nhận xác nhận thay đối tác. |
| **Quản trị** `/admin` | Phân vai trò, danh mục lĩnh vực, trọng số tiêu chí. Các action `updateRoleAction`, `saveCategoryAction`, `saveCriteriaAction` đã có. |
| **Khác** | E2E Playwright. Dark mode (token đã có sẵn). Trang 404/lỗi theo design. Gỡ thư viện chưa dùng: `@tanstack/react-query`, `@tanstack/react-table`, `@react-pdf/renderer`, `cn`. |
