# PHASE-002 · 30 — Giao việc theo repo

<!-- [2026-12-05 07:13 PM Johnny Chu - Chu Hoàng Anh] UIF-4 — phase xuyên repo thứ hai: giao việc Universal Item Framework -->

> Mã việc trùng [CHECKLIST.md](CHECKLIST.md). Mỗi việc: đọc chuẩn [`bizcity_item_lifecycle@1`](../../standard/BIZCITY-ITEM-LIFECYCLE-v1.md) trước; không viết lại thứ lõi đã có (R-CORE-FIRST).

## open-silk (open-core) — khung

- **Vai:** hiện thực Item Type Registry + Capability Registry + Lifecycle Policy trên Entity Registry, Common Catalog (`item_classes`), Document SDK, action runtime. **Không:** định khoản, bảng danh mục theo loại, engine theo ngành, workflow engine thứ hai.
- **Lane:** việc catalog / registry thuộc lane **T**, tự giữ chỗ ở `docs/phases/CLAIMS.md` của open-core (LANES §2). Việc phát hành thuộc lane R.
- **UIF-OS-1 (UIF-00 audit):** viết `docs/phases/PHASE-005-KHUNG-UNG-DUNG-KHAI-BAO/31-UNIVERSAL-ITEM-FRAMEWORK.md`: gap matrix **ghim commit** từng repo, quyết định reuse / extend / keep cho từng lớp (chuẩn §1 bảng vai, NC-009 §3 danh sách khoảng trống chưa xác minh); chạy thật trước khi kết luận từng gap.
- **UIF-OS-2:** Item Type Registry: key ổn định, phiên bản, `extends` (≤ 3 tầng, không vòng — Q-UIF-2), một nguồn chủ mở rộng `item_classes` / Common Catalog (Q-UIF-1); đọc `schema/item-lifecycle/golden-profiles.json` làm hồ sơ mặc định.
- **UIF-OS-3:** Capability Registry: nạp sổ 30 năng lực; chặn năng lực chưa đăng ký, xung đột, trái bản chất (dịch vụ + `stock`) ở **server**, không chỉ ẩn nút.
- **UIF-OS-4:** Lifecycle Policy: chuyển có guard + `link` (`document_links`) + `keys` trên bản ghi; sự kiện qua outbox, lặp lời gọi không nhân bản movement / thẻ.
- **UIF-OS-5:** trường tuỳ biến + form / danh sách / lọc / nhập xuất / schema MCP tự sinh (View Framework); **không** sinh CRUD thẳng cho sổ, chứng từ đã ghi, custody đã xác nhận.
- **UIF-OS-6:** template / Business Spec khai được sáu hồ sơ; thử UIF-AT01 (loại thứ N, 0 sửa mã, 0 DDL).
- **Đo:** UIF-L2 (AT01–03, 06, 09–11, 15); `item-lifecycle-check --app … --strict` ĐẠT trên app mẫu.

## open-ketoan — sự thật tài chính và mẫu vàng

- **Đề xuất chi tiết của open-platform:** [40-DE-XUAT-OPEN-KETOAN.md](40-DE-XUAT-OPEN-KETOAN.md) (ánh xạ, khoảng trống, tệp khai nháp) <!-- [2026-12-05 08:30 PM Johnny Chu - Chu Hoàng Anh] UIF-P-5 -->.
- **Vai:** chứng minh sáu vòng đời trên PostgreSQL thật; giữ định khoản (UIF-R07). **Không:** fork registry, tạo Item Master riêng cho từng phân hệ, đổi tên / bỏ loại DM20 đang chạy.
- **UIF-KT-1:** `bizcity.item-lifecycle.json` ở gốc: ánh xạ DM20 theo Q-UIF-3 (hàng bán, quà → `goods`; vật tư → `consumable`; CCDC, trưng bày → `tool`; tài sản → `fixed_asset`; dịch vụ → `service`; `raw_material` khai loại mới); khai `keys` cho từng loại; `item-lifecycle-check --app --strict` ĐẠT (**UIF-L0**). Sổ nợ: R-STD-UIF-4.
- **UIF-KT-2:** sáu test luồng vàng + ca âm + fixture của từng hồ sơ (`golden-profiles.json`), trỏ vào `tests` của tệp khai (**UIF-L1**: AT04, 05, 07, 08). Nguyên vật liệu chưa có module sản xuất ⇒ ghi chặn, **không giả PASS**. Sổ nợ: R-STD-UIF-6.
- **UIF-KT-3:** định danh + liên kết: mọi bản ghi vòng đời mang `keys` §2b, mỗi bước sau bước đầu ghi `document_links` đúng vai; migration additive + backfill idempotent; UIF-AT15 truy ngược từ thanh lý / trả hàng về chứng từ mua. Sổ nợ: R-STD-UIF-16.
- **UIF-KT-4:** rà 0205 (khoá duy nhất theo dòng sổ nguồn) với **một dòng mua nhiều thẻ**; giá vốn xuất kho đổi sau ghi tăng ⇒ chứng từ điều chỉnh (Q-UIF-5). Chạy thật rồi mới kết luận; giữ khoá cho tới khi có khoá thay thế đã diễn tập.

## open-kiot, open-cake, app Business Spec

Khi có nghiệp vụ vật phẩm: khai loại theo hồ sơ vàng bằng `bizcity.item-lifecycle.json`, **UIF-L0**; không fork registry. Chưa giữ chỗ phase.

## bizcity-platform

UIF-P-1…3 (chuẩn, schema + golden, bộ kiểm) đã xong ở PR #67. **UIF-P-4:** phiếu nghiệm thu + `BAN-GIAO.md` khi có app đạt UIF-L1 đầu tiên.
