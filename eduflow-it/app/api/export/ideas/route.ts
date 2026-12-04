import ExcelJS from "exceljs";
import { getSessionUser } from "@/lib/auth";
import { fmtDate, fmtPercent } from "@/lib/format";
import { getRepo } from "@/lib/repo";
import { buildReport } from "@/lib/reports";
import { DELIVERY_LABELS, SEGMENT_LABELS, STATUS_META } from "@/lib/workflow";

const HEADER_FILL: ExcelJS.Fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF4600C0" } };

function styleHeader(ws: ExcelJS.Worksheet) {
  const row = ws.getRow(1);
  row.font = { bold: true, color: { argb: "FFFFFFFF" } };
  row.fill = HEADER_FILL;
  row.alignment = { vertical: "middle" };
  row.height = 22;
  ws.views = [{ state: "frozen", ySplit: 1 }];
}

/** Excel workbook: all ideas (except drafts), KPI summary and field breakdown. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const repo = await getRepo();
  const [ideas, history, categories, partners, users] = await Promise.all([
    repo.listIdeas(),
    repo.listHistory(),
    repo.listCategories(),
    repo.listPartners(),
    repo.listUsers(),
  ]);
  const report = buildReport(ideas, history, categories, partners);
  const name = <T extends { id: string }>(list: T[], id: string | null, key: (t: T) => string) => {
    const hit = list.find((x) => x.id === id);
    return hit ? key(hit) : "";
  };

  const wb = new ExcelJS.Workbook();
  wb.creator = "EduFlow IT";
  wb.created = new Date();

  const ws = wb.addWorksheet("Ý tưởng");
  ws.columns = [
    { header: "Mã", key: "code", width: 11 },
    { header: "Tên chương trình", key: "title", width: 48 },
    { header: "Phân khúc", key: "segment", width: 14 },
    { header: "Lĩnh vực", key: "category", width: 22 },
    { header: "Trạng thái", key: "status", width: 18 },
    { header: "Đối tác", key: "partner", width: 24 },
    { header: "Người đề xuất", key: "owner", width: 20 },
    { header: "Hình thức", key: "delivery", width: 14 },
    { header: "Số giờ", key: "hours", width: 9 },
    { header: "Học viên", key: "learners", width: 10 },
    { header: "Ngày tạo", key: "created", width: 12 },
    { header: "Ngày gửi", key: "submitted", width: 12 },
    { header: "Ngày quyết định", key: "decided", width: 15 },
    { header: "Dự kiến khai giảng", key: "launch", width: 17 },
  ];
  for (const i of ideas.filter((x) => x.status !== "draft").sort((a, b) => a.code.localeCompare(b.code))) {
    ws.addRow({
      code: i.code,
      title: i.title,
      segment: SEGMENT_LABELS[i.segment],
      category: name(categories, i.categoryId, (c) => c.name),
      status: STATUS_META[i.status].label,
      partner: name(partners, i.partnerId, (p) => p.name),
      owner: name(users, i.ownerId, (u) => u.fullName),
      delivery: DELIVERY_LABELS[i.deliveryMode],
      hours: i.plannedHours,
      learners: i.targetLearners,
      created: fmtDate(i.createdAt),
      submitted: i.submittedAt ? fmtDate(i.submittedAt) : "",
      decided: i.decidedAt ? fmtDate(i.decidedAt) : "",
      launch: i.plannedLaunch ? fmtDate(i.plannedLaunch) : "",
    });
  }
  styleHeader(ws);
  ws.autoFilter = { from: "A1", to: "N1" };

  const kpi = wb.addWorksheet("Tổng hợp");
  kpi.columns = [
    { header: "Chỉ số", key: "k", width: 40 },
    { header: `Giá trị (${report.quarter})`, key: "v", width: 22 },
  ];
  kpi.addRows([
    { k: "Tổng ý tưởng đang quản lý", v: report.managed },
    { k: "Tỷ lệ duyệt gói Doanh nghiệp", v: report.b2bApprovalRate !== null ? fmtPercent(report.b2bApprovalRate) : "–" },
    { k: "Số hồ sơ Doanh nghiệp đã quyết định", v: report.b2bDecided },
    { k: "Thời gian duyệt trung bình (ngày)", v: report.avgApprovalDays !== null ? Number(report.avgApprovalDays.toFixed(1)) : "–" },
    { k: "Học viên dự kiến tiếp cận", v: report.learners },
  ]);
  kpi.addRow({});
  kpi.addRow({ k: "Phễu chuyển đổi", v: "Số ý tưởng · tỷ lệ" }).font = { bold: true };
  for (const f of report.funnel) kpi.addRow({ k: f.label, v: `${f.count} · ${fmtPercent(f.rate)}` });
  kpi.addRow({});
  kpi.addRow({ k: "Xu hướng theo tháng", v: "Đề xuất / Phê duyệt" }).font = { bold: true };
  for (const t of report.trend) kpi.addRow({ k: t.month, v: `${t.submitted} / ${t.approved}` });
  styleHeader(kpi);

  const cat = wb.addWorksheet("Theo lĩnh vực");
  cat.columns = [
    { header: "Lĩnh vực", key: "name", width: 28 },
    { header: "Số ý tưởng", key: "count", width: 12 },
    { header: "Tỷ trọng", key: "share", width: 12, style: { numFmt: "0%" } },
  ];
  for (const c of report.byCategory) cat.addRow({ name: c.category.name, count: c.count, share: c.share });
  styleHeader(cat);

  const buf = await wb.xlsx.writeBuffer();
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(buf, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="eduflow-bao-cao-${stamp}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
