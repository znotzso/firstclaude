import { describe, expect, it } from "vitest";
import { buildQueue } from "@/lib/queue";
import { buildReport } from "@/lib/reports";
import { seed, seedDetails } from "./fixtures";

const NOW = new Date("2026-12-04T03:00:00Z");

describe("hàng đợi việc cần duyệt", () => {
  const s = seed();
  const details = seedDetails();
  const who = (id: string) => s.users.find((u) => u.id === id)!;

  it("quản lý thấy việc sơ duyệt và B2B", () => {
    const kinds = buildQueue(who("u-tuan"), details, NOW).map((i) => i.kind);
    expect(kinds).toContain("triage");
    expect(kinds).toContain("b2b");
    expect(kinds).not.toContain("review");
  });

  it("chuyên gia chỉ thấy ý tưởng được phân công mà chưa chấm", () => {
    const items = buildQueue(who("u-hoang"), details, NOW);
    expect(items.length).toBeGreaterThan(0);
    for (const it of items) {
      expect(it.kind).toBe("review");
      const d = details.find((x) => x.idea.id === it.idea.id)!;
      expect(d.assignments.some((a) => a.reviewerId === "u-hoang")).toBe(true);
      expect(d.reviews.some((r) => r.reviewerId === "u-hoang")).toBe(false);
    }
  });

  it("việc quá hạn được xếp lên đầu", () => {
    const items = buildQueue(who("u-tuan"), details, new Date("2027-06-01T00:00:00Z"));
    const firstOnTime = items.findIndex((i) => !i.overdue);
    if (firstOnTime >= 0) expect(items.slice(firstOnTime).every((i) => !i.overdue)).toBe(true);
  });
});

describe("báo cáo", () => {
  const s = seed();
  const r = buildReport(s.ideas, s.history, s.categories, s.partners, NOW);

  it("đúng quý và không tính nháp/lưu trữ", () => {
    expect(r.quarter).toBe("Q4/2026");
    expect(r.managed).toBe(s.ideas.filter((i) => i.status !== "draft" && i.status !== "archived").length);
  });

  it("phễu giảm dần và tỷ lệ nằm trong [0, 1]", () => {
    for (let k = 1; k < r.funnel.length; k++) {
      expect(r.funnel[k].count).toBeLessThanOrEqual(r.funnel[k - 1].count);
    }
    for (const f of r.funnel) expect(f.rate).toBeGreaterThanOrEqual(0);
    for (const f of r.funnel) expect(f.rate).toBeLessThanOrEqual(1);
  });

  it("tỷ trọng theo lĩnh vực cộng lại bằng 100%", () => {
    const total = r.byCategory.reduce((a, c) => a + c.share, 0);
    expect(total).toBeCloseTo(1);
  });

  it("xu hướng có 6 tháng gần nhất", () => {
    expect(r.trend).toHaveLength(6);
    expect(r.trend.at(-1)?.month).toBe("T12/26");
  });
});
