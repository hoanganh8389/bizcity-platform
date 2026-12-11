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
| V2-0 chốt | LCQ-01 / 02 | ☑ luật + bảng 16 vai trò; Q-LCL-1…8 chủ chốt 2026-12-10 (§3) <!-- [2026-12-10 11:04 PM Johnny Chu - Chu Hoàng Anh] LCQ-03 --> |
| V2-1 inventory | LCQ-02 / 02b | ◐ [ADR-0003](../../adr/ADR-0003-bo-trich-symbol-thu-vien.md) chấp nhận 2026-12-10: Compiler API nạp từ `tools/lean-code` (không phụ thuộc mới), khuôn `bizcity_symbol_inventory@1`, bản công khai theo `library/allowlist.json` <!-- [2026-12-10 11:06 PM Johnny Chu - Chu Hoàng Anh] LCQ-02 --> · `tools/symbol-inventory.mjs` + SC-SYM-1…3 trong `npm test`; open-silk 0.8.0-beta.18: 3.530 symbol nội bộ, 518 công khai theo allowlist đề xuất (TSDoc 52 %, vai trò 0 %) ở `library/open-silk/0.8.0-beta.18.json` — allowlist chủ duyệt 2026-12-10 <!-- [2026-12-10 11:38 PM Johnny Chu - Chu Hoàng Anh] LCQ-02 --> <!-- [2026-12-10 11:17 PM Johnny Chu - Chu Hoàng Anh] LCQ-02 --> |
| V2-2 lịch sử, ghi công | LCQ-02 / 07 | ◐ `symbol-inventory changes`: biên nhận `bizcity_symbol_changes@1` giữa hai bản kiểm kê (added · removed · moved · signature · doc · visibility · role · unresolved); đổi tên cùng chữ ký ⇒ `unresolved` kèm ứng viên, không tính xoá; bằng chứng = số PR gộp chạm tệp. open-silk beta.17 → beta.18: API công khai không đổi (`library/open-silk/changes/`); nội bộ beta.17 → main: 25 thay đổi, 25/25 có PR. Còn: người góp theo PR (vai R-STD-LCQ-14) — lấy ở V2-6 <!-- [2026-12-10 11:41 PM Johnny Chu - Chu Hoàng Anh] LCQ-07 --> |
| V2-3 Library First | LCQ-03 | ☑ khối + mẫu PR + công cụ đồng bộ; skill `skills/library-first` + EVAL (L1…L9); lệnh `symbol-inventory find` (tra theo bản ghim, không dấu) — khối mục 5 trỏ lệnh này <!-- [2026-12-10 11:49 PM Johnny Chu - Chu Hoàng Anh] LCQ-03 --> |
| V2-4 pilot nhỏ | LCQ-04 | ◐ `symbol-inventory advise --repo <dir>`: symbol công khai mới / đổi chữ ký (gói allowlist) thiếu mô tả hoặc `@bizcity-role` so với bản mới nhất trong `library/` ⇒ nhắc, luôn thoát 0 (Q-LCL-8 advisory). Thử: export mới không TSDoc ở module-sdk ⇒ 1 nhắc. Pilot ở open-silk (lệnh bọc) <!-- [2026-12-10 11:53 PM Johnny Chu - Chu Hoàng Anh] LCQ-04 --> |
| V2-5 tài nguyên theo bản phát hành | LCQ-05 | ◐ `symbol-inventory release --repo <dir> --release <v>`: bản công khai + biên nhận so với bản trước + mục lục `library/index.json` (SC-SYM-4 trong `npm test`). open-silk beta.16, 17, 18 đã nạp (518 symbol công khai mỗi bản, API không đổi giữa ba bản; **sinh lại 2026-12-11: 604 / 608 / 608** sau khi sửa thiếu xuất lại — beta.16 → 17 thêm 4, đổi chữ ký 1 <!-- [2026-12-11 01:32 PM Johnny Chu - Chu Hoàng Anh] LCL-C02 -->). `catchup --repo <dir>`: bizcity-platform tự kéo các tag mới hơn bản mới nhất trong `library/` (worktree tạm ở tag, chính sách + typescript của HEAD repo app) — repo app không cần quyền ghi sang đây, không cần Actions; chạy lại ra cùng dữ liệu (chỉ khác giờ sinh) <!-- [2026-12-10 11:49 PM Johnny Chu - Chu Hoàng Anh] LCQ-05 -->. Còn: chạy `catchup` theo lịch <!-- [2026-12-10 11:45 PM Johnny Chu - Chu Hoàng Anh] LCQ-05 --> |
| V2-6 cổng thông tin | LCQ-07 / 05 | ◐ `bizcity.vn/developers/` trên WordPress (Q-LCL-2, 3); bizcity-platform sinh dữ liệu tĩnh. bizcity-web #4: shortcode `[bizcity_open_library]` đọc `library/index.json` + bản phát hành từ raw GitHub (đệm 1 giờ), lọc gói / vai trò / chữ, biên nhận thay đổi. Còn (trên máy, chủ làm): đưa mu-plugin lên bizcity.vn, tạo trang `/developers/` chứa shortcode <!-- [2026-12-11 01:32 PM Johnny Chu - Chu Hoàng Anh] LCL-C02 — sửa chỗ giữ dấu hỏng ('+T+') của lần sửa trước: thay đổi V2-6 thuộc LCQ-07 ngày 2026-12-10 --> |
| V2-7 rollout | LCQ-06 / 07 | ◐ khối mục 5 (lệnh `find`) đã vào open-ketoan #1352, open-silk #630, open-cake #34, open-kiot #22; Lean Code chỉ báo cho open-cake #35, open-kiot #23 (chờ chủ duyệt sổ nợ). Còn: khai `@bizcity-role` ở lõi (vai trò 0 %), đưa trang `/developers/` lên bizcity.vn <!-- [2026-12-11 12:02 AM Johnny Chu - Chu Hoàng Anh] LCQ-06 --> |

Đường găng open-ketoan PHASE-045 / 046 giữ ưu tiên; thư viện không là điều kiện cắt UAR hay phát hành open-silk.

> **V4 (2026-12-11):** tracking cộng đồng, bảo mật, vòng tự cải tiến của agent — [· 32](32-COMMUNITY-TRACKING-SECURITY.md), lát LCL-C01…C07; câu chờ Q-LCL-9…12. <!-- [2026-12-11 12:08 AM Johnny Chu - Chu Hoàng Anh] LCQ-07 -->

## 3. Quyết định của chủ (Q-LCL) — chốt 2026-12-10

<!-- [2026-12-10 11:04 PM Johnny Chu - Chu Hoàng Anh] LCQ-03 — chủ chốt Q-LCL-1…8 ngày 2026-12-10; Q-LCL-2 sửa cùng ngày: "bizcity.vn/developers/ — đi theo wp, ko tạo subdomain" (thay developer.bizcity.vn), kéo theo Q-LCL-3. -->

| Mã | Câu hỏi | Chủ chốt | Hệ quả |
|---|---|---|---|
| Q-LCL-1 | Tên công khai | **Bizcity Open Library** | tên quản trị nội bộ vẫn là "Code Asset Ledger"; văn bản nội bộ dùng "thư viện năng lực" |
| Q-LCL-2 | Địa chỉ | **`bizcity.vn/developers/`** trên WordPress của bizcity.vn — **không** tạo subdomain (chủ sửa 2026-12-10, thay `developer.bizcity.vn`) | không đụng DNS |
| Q-LCL-3 | Xuất bản | **trang hiển thị qua WordPress** ở `bizcity.vn/developers/`; chưa mở repo mới khi chưa cần | bizcity-platform chỉ sinh **dữ liệu tĩnh** (JSON / Markdown) theo bản phát hành; WordPress đọc và hiển thị. Cách nạp vào WP (plugin / import) là việc của lát V2-6 |
| Q-LCL-4 | Phạm vi công khai | **theo danh sách cho phép (allowlist)**: API công khai, tài nguyên nghiệp vụ, người đóng góp | mặc định **không** công khai; mục ngoài allowlist chỉ ở bản nội bộ. Người đóng góp chỉ công bố tên / hồ sơ công khai đã có (R-STD-LCQ-14) |
| Q-LCL-5 | Bộ trích symbol | **TypeScript Compiler API** để trích; **TypeDoc** hỗ trợ trình bày | ADR-0003 (phụ thuộc chỉ dev, như ADR-0002) trước khi viết bộ trích (lát V2-1) |
| Q-LCL-6 | Bảng 16 vai trò | **duyệt** | §10.1 của chuẩn hết trạng thái nháp; vẫn là mô tả, chưa làm cổng (Q-LCL-8) |
| Q-LCL-7 | Ghi "có AI hỗ trợ" | **giữ nguyên quy định attribution hiện hành** | không ghi agent / model ở commit, PR, dấu R-SIG, hồ sơ người đóng góp (R-NO-AI-ATTRIBUTION, R-STD-LCQ-15) |
| Q-LCL-8 | Nấc cổng thư viện | **advisory trước, enforced sau pilot** | như Lean Code: chỉ báo ở hook / PR; chuyển chặn cần chữ chốt riêng sau pilot (RULE-QUALITY-GATE) |

## 4. Ràng buộc

- Một nguồn: mã + TSDoc + tệp ngữ nghĩa có chủ + Git / PR. Trang tài liệu và chỉ mục là bản chiếu, đánh dấu "sinh tự động", không sửa tay.
- Không thêm phụ thuộc lúc chạy, CSDL, dịch vụ hay gói chỉ để làm danh mục; công cụ ở dev / CI (ADR-0002 làm mẫu).
- Ghi công không thay giấy phép / DCO; không xếp hạng theo số commit, LOC, số hàm.
- Không gộp hàm vì giống cú pháp; hàm ghi sổ / FIFO / bình quân là nghiệp vụ khác nhau (R-STD-LCQ-10).
- Không công bố dữ liệu khách, email commit, bí mật, đồ thị riêng tư.
