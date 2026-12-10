# PHASE-005 · 30 — Thư viện năng lực sống (Code Asset Ledger v2): phần nhận ngay, phần chờ chốt

<!-- [2026-12-10 09:14 PM Johnny Chu - Chu Hoàng Anh] LCQ-03 — chủ giao đặc tả "Bizcity Living Code Library / Code Asset Ledger v2.0" (2026-12-10) và chỉ đạo: contributor ở mọi repo của chủ phải được cập nhật canon để tự động hoá việc xây thư viện. Tài liệu này nhận phần luật cho người đóng góp + khối chỉ dẫn chung ngay; phần lưu trữ, xuất bản, tên miền chờ chủ chốt. -->

> **Nguồn yêu cầu:** `BIZCITY-LCQ-CODE-ASSET-LEDGER-SPEC-v2.md` (đề xuất của chủ, 2026-12-10; không chép vào repo). Tên lệnh, schema, đường dẫn, tên miền, KPI trong đặc tả là **đề xuất**; chỉ thành chuẩn khi nằm trong tệp chuẩn trên `main` và có phép kiểm chạy được.

## 0. Một câu

**Mỗi PR làm mã tốt hơn và thư viện giàu tri thức hơn:** tra trước khi viết, sửa mã cùng ý nghĩa và lý do, giữ lịch sử khi đổi tên / dời / gộp, ghi công theo bằng chứng. Không dựng CSDL, dịch vụ hay registry chạy mới: Git, mã nguồn, TSDoc và PR là nguồn; danh mục, trang tài liệu, chỉ mục cho AI là bản chiếu sinh lại được.

## 1. Nhận ngay (PR này)

| Phần đặc tả v2 | Đặt ở đâu | Phép kiểm |
|---|---|---|
| §7.1 Library First, §7.2 khối AGENTS | mục **"Thư viện trước"** trong khối chung [`templates/loi-truoc/AGENTS-khoi.md`](../../../templates/loi-truoc/AGENTS-khoi.md) — mọi repo đã chép khối này (open-ketoan, open-silk, open-cake, open-kiot) | SC-STD-4 cảnh báo khối / mẫu PR cũ |
| §7.2 ô mẫu PR (`library_lookup`, `asset_delta`, lý do, ghi công) | bốn dòng mới trong [`templates/loi-truoc/pull_request_template.md`](../../../templates/loi-truoc/pull_request_template.md) | SC-STD-4 |
| tự động hoá cập nhật canon cho contributor | [`tools/agents-block.mjs`](../../../tools/agents-block.mjs): `--repo <dir>` báo lệch, `--write` thay đúng khối có dấu + mục "Lõi hay app?" của mẫu PR, giữ phần riêng của repo | `--self-test` trong `npm test` |
| §2 phân loại 16 vai trò, §4 ghi công, §3 lịch sử, §5 trạng thái nguồn gốc trường | [`bizcity_code_quality@1` §10](../../standard/BIZCITY-CODE-QUALITY-v1.md) (0.3.0-draft), luật R-STD-LCQ-11…16 | chưa có máy kiểm — luật cho người và agent, rà ở PR |

## 2. Ánh xạ các lát v2 vào gói PHASE-005

| Lát v2 | Gói | Trạng thái |
|---|---|---|
| V2-0 chốt | LCQ-01 / 02 | ◐ phần luật + phân loại nháp ở PR này; Q-LCL-1…8 (§3) chờ chủ |
| V2-1 inventory | LCQ-02 / 02b | ☐ cần ADR bộ trích symbol (TypeScript Compiler API / TypeDoc, chỉ dev) |
| V2-2 lịch sử, ghi công | LCQ-02 / 07 | ☐ biên nhận thay đổi theo PR; nguồn gốc `unknown` được phép |
| V2-3 Library First | LCQ-03 | ◐ khối + mẫu PR + công cụ đồng bộ ở PR này; skill / EVAL còn lại |
| V2-4 pilot nhỏ | LCQ-04 | ☐ sau sổ nợ pilot open-ketoan (giữ chỗ open-ketoan #1321) |
| V2-5 tài nguyên theo bản phát hành | LCQ-05 | ☐ |
| V2-6 cổng thông tin | LCQ-07 / 05 | ☐ chờ Q-LCL-2, Q-LCL-3 |
| V2-7 rollout | LCQ-06 / 07 | ☐ |

Đường găng open-ketoan PHASE-045 / 046 giữ ưu tiên; thư viện không là điều kiện cắt UAR hay phát hành open-silk.

## 3. Chờ chủ chốt (Q-LCL)

| Mã | Câu hỏi | Mặc định tạm cho tới khi chốt |
|---|---|---|
| Q-LCL-1 | Tên công khai "Bizcity Living Code Library" / tên quản trị "Code Asset Ledger" | dùng "thư viện năng lực" trong văn bản nội bộ |
| Q-LCL-2 | Tên miền: `developer.bizcity.vn` hay `docs.bizcity.vn` hay `bizcity.vn/resources/` | chưa xuất bản gì; không đụng DNS / website |
| Q-LCL-3 | Ai giữ quyền xuất bản (Pages / host tĩnh / Wiki), repo xuất bản riêng hay không | chỉ sinh bản xem trước tại máy, ghi `BLOCKED` phần xuất bản |
| Q-LCL-4 | Trường và repo nào được công khai (danh sách cho phép) | không công khai gì ngoài GitHub sẵn có |
| Q-LCL-5 | Bộ trích symbol: TypeScript Compiler API, TypeDoc hay cả hai (ADR phụ thuộc, chỉ dev) | đề xuất thử cả hai trên fixture rồi ADR-0003 |
| Q-LCL-6 | Duyệt bảng 16 vai trò (§10.1 chuẩn) và ánh xạ với lớp / manifest đang có | bảng ở trạng thái nháp, agent dùng để mô tả, không làm cổng |
| Q-LCL-7 | Có ghi siêu dữ liệu "có công cụ AI hỗ trợ" trong bằng chứng nội bộ không | **không** — giữ R-NO-AI-ATTRIBUTION, R-SIG |
| Q-LCL-8 | Nấc bật cổng thư viện (advisory → calibrated → enforced) cho API công khai mới | advisory: rà ở PR, không chặn |

## 4. Ràng buộc

- Một nguồn: mã + TSDoc + tệp ngữ nghĩa có chủ + Git / PR. Trang tài liệu và chỉ mục là bản chiếu, đánh dấu "sinh tự động", không sửa tay.
- Không thêm phụ thuộc lúc chạy, CSDL, dịch vụ hay gói chỉ để làm danh mục; công cụ ở dev / CI (ADR-0002 làm mẫu).
- Ghi công không thay giấy phép / DCO; không xếp hạng theo số commit, LOC, số hàm.
- Không gộp hàm vì giống cú pháp; hàm ghi sổ / FIFO / bình quân là nghiệp vụ khác nhau (R-STD-LCQ-10).
- Không công bố dữ liệu khách, email commit, bí mật, đồ thị riêng tư.
