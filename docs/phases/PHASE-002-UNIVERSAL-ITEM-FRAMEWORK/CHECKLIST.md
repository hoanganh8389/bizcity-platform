# PHASE-002-UNIVERSAL-ITEM-FRAMEWORK — checklist

<!-- [2026-12-05 07:13 PM Johnny Chu - Chu Hoàng Anh] UIF-4 — phase xuyên repo thứ hai: giao việc Universal Item Framework -->

> Ký hiệu: ☐ chưa làm · ◐ đang làm · ☑ xong (có bằng chứng) · ⛔ bị chặn. Sinh lại bảng việc: `node tools/bang-viec.mjs --repo . --write`.

| Mã | Repo | Việc | Đợt | Trạng thái |
|---|---|---|---|---|
| UIF-0 | chủ | chốt Q-UIF-1…8 + bốn nguyên tắc master; duyệt chuẩn 1.0.0 (2026-12-05) | W0 | ☑ |
| UIF-P-1 | bizcity-platform | chuẩn `BIZCITY-ITEM-LIFECYCLE-v1.md` + `standards.json` + bản đồ + CHANGELOG (PR #67 `638fe69`) | W0 | ☑ |
| UIF-P-2 | bizcity-platform | `schema/item-lifecycle/` golden + schema + vector | W0 | ☑ |
| UIF-P-3 | bizcity-platform | `tools/item-lifecycle-check.mjs` (SC-UIF-1…4, tự kiểm 23 ca) vào `npm test` | W0 | ☑ |
| UIF-P-5 | bizcity-platform | đề xuất bàn giao open-ketoan: ánh xạ DM20, khoảng trống `keys`, đường vàng đã có / chưa (tệp 40 + `de-xuat/`) <!-- [2026-12-05 08:30 PM Johnny Chu - Chu Hoàng Anh] UIF-P-5 --> | W1 | ☑ |
| UIF-OS-T | open-silk | máy kiểm UIF của lõi `tools/kiem-uif.mjs` (bằng chứng cho Trust Engine; không sửa rubric) — open-silk#344, **chờ merge** <!-- [2026-12-05 09:05 PM Johnny Chu - Chu Hoàng Anh] UIF-P-6 — đồng bộ trạng thái theo PR đã merge --> <!-- [2026-12-05 09:05 PM Johnny Chu - Chu Hoàng Anh] UIF-P-6 — đồng bộ trạng thái theo PR đã merge --> | W2 | ◐ |
| UIF-OS-1 | open-silk | UIF-00 audit: `31-UNIVERSAL-ITEM-FRAMEWORK.md`, gap matrix ghim commit (open-silk#339, PHASE-005 · 31) | W1 | ☑ |
| UIF-KT-1 | open-ketoan | `bizcity.item-lifecycle.json`: ánh xạ DM20 + `keys`, `--strict` ĐẠT (UIF-L0) — đã giao: [open-ketoan#928](https://github.com/hoanganh8389/open-ketoan/issues/928), tệp nháp ở `de-xuat/` | W1 | ◐ |
| UIF-OS-2 | open-silk | Item Type Registry trên Common Catalog — xong: registry trong tiến trình (#339) + con trỏ `cc_items.type_key / type_version` (#343, không bảng mới); chưa: loại do người dùng tạo lúc chạy (chỉ khi có app độc lập cần) | W2 | ◐ |
| UIF-OS-3 | open-silk | Capability Registry + chặn ở server — xong ở mức registry trong tiến trình (`assertItemCapability`, #339); chưa gắn vào action vật phẩm thật | W2 | ◐ |
| UIF-KT-2 | open-ketoan | sáu test luồng vàng + ca âm + fixture (UIF-L1) | W2 | ☐ |
| UIF-KT-3 | open-ketoan | `keys` + `document_links` trên bản ghi vòng đời; UIF-AT15 | W2 | ☐ |
| UIF-KT-4 | open-ketoan | rà 0205 một dòng nhiều thẻ + giá vốn đổi sau ghi tăng | W2 | ☐ |
| UIF-OS-4 | open-silk | Lifecycle Policy: guard, `link`, `keys`, outbox, idempotency — xong: kiểm chuyển hợp lệ (`itemTransition`); chưa: ghi `document_links` + `keys` lên bản ghi, outbox | W3 | ☐ |
| UIF-OS-5 | open-silk | trường tuỳ biến + form / danh sách / nhập xuất / MCP tự sinh | W3 | ☐ |
| UIF-OS-6 | open-silk | template khai sáu hồ sơ; thử UIF-AT01 (0 mã, 0 DDL) | W3 | ☐ |
| UIF-P-4 | bizcity-platform | phiếu nghiệm thu UIF + BAN-GIAO khi có app đạt UIF-L1 | W4 | ☐ |
