| ◐ (sáu hồ sơ đăng ký được bằng cấu hình, 0 mã 0 DDL — UIF-C2; chưa có template khai sẵn) || ☑ (4a–4d: `recordItemStep(s)`, `core.item.journey`, hướng dẫn + ví dụ; UIF-C7…C10; còn đăng ký loại sự kiện vào registry chung — lane R) || ☑ (cổng năng lực / chuyển ở server; UIF-C4) || ☑ (loại bằng cấu hình + cột `type_key` trên `cc_items`, chủ chốt không thêm bảng loại; UIF-C2, C6) || ☑ (`31-UNIVERSAL-ITEM-FRAMEWORK.md`) |# PHASE-002-UNIVERSAL-ITEM-FRAMEWORK — checklist☑ (tài liệu  ở open-silk PHASE-005) <!-- [2026-12-06 01:23 PM Johnny Chu - Chu Hoàng Anh] UIF-OS-1 --> |☑ registry loại trong tiến trình, từ cấu hình, không bảng (chủ chốt 2026-12-05); open-silk #351…#357 <!-- [2026-12-06 01:23 PM Johnny Chu - Chu Hoàng Anh] UIF-OS-2 --> |☑ sổ năng lực + chặn ở server (open-silk, UIF-C4 / C5) <!-- [2026-12-06 01:23 PM Johnny Chu - Chu Hoàng Anh] UIF-OS-3 --> |☑ cổng ghi `recordItemSteps` (#357), `core.item.journey` (#359), hướng dẫn + sự kiện bước (#369) <!-- [2026-12-06 01:23 PM Johnny Chu - Chu Hoàng Anh] UIF-OS-4 --> |

<!-- [2026-12-06 01:30 AM Johnny Chu - Chu Hoàng Anh] UIF — cập nhật theo bản đã làm ở open-silk -->

<!-- [2026-12-05 07:13 PM Johnny Chu - Chu Hoàng Anh] UIF-4 — phase xuyên repo thứ hai: giao việc Universal Item Framework -->

> Ký hiệu: ☐ chưa làm · ◐ đang làm · ☑ xong (có bằng chứng) · ⛔ bị chặn. Sinh lại bảng việc: `node tools/bang-viec.mjs --repo . --write`.

| Mã | Repo | Việc | Đợt | Trạng thái |
|---|---|---|---|---|
| UIF-0 | chủ | chốt Q-UIF-1…8 + bốn nguyên tắc master; duyệt chuẩn 1.0.0 (2026-12-05) | W0 | ☑ |
| UIF-P-1 | bizcity-platform | chuẩn `BIZCITY-ITEM-LIFECYCLE-v1.md` + `standards.json` + bản đồ + CHANGELOG (PR #67 `638fe69`) | W0 | ☑ |
| UIF-P-2 | bizcity-platform | `schema/item-lifecycle/` golden + schema + vector | W0 | ☑ |
| UIF-P-3 | bizcity-platform | `tools/item-lifecycle-check.mjs` (SC-UIF-1…4, tự kiểm 23 ca) vào `npm test` | W0 | ☑ |
| UIF-P-5 | bizcity-platform | đề xuất bàn giao open-ketoan: ánh xạ DM20, khoảng trống `keys`, đường vàng đã có / chưa (tệp 40 + `de-xuat/`) <!-- [2026-12-05 08:30 PM Johnny Chu - Chu Hoàng Anh] UIF-P-5 --> | W1 | ☑ |
| UIF-OS-1 | open-silk | UIF-00 audit: `31-UNIVERSAL-ITEM-FRAMEWORK.md`, gap matrix ghim commit | W1 | ☑ tài liệu `31-UNIVERSAL-ITEM-FRAMEWORK.md` ở open-silk PHASE-005 <!-- [2026-12-06 01:23 PM Johnny Chu - Chu Hoàng Anh] UIF-OS-1 --> |
| UIF-KT-1 | open-ketoan | `bizcity.item-lifecycle.json`: ánh xạ DM20 + `keys`, `--strict` ĐẠT (UIF-L0) | W1 | ☐ |
| UIF-OS-2 | open-silk | Item Type Registry trên `item_classes` / Common Catalog | W2 | ☑ registry loại trong tiến trình, từ cấu hình, không bảng (chủ chốt 2026-12-05); open-silk #351…#357 <!-- [2026-12-06 01:23 PM Johnny Chu - Chu Hoàng Anh] UIF-OS-2 --> |
| UIF-OS-3 | open-silk | Capability Registry + chặn ở server | W2 | ☑ sổ năng lực + chặn ở server (open-silk, kiem-uif UIF-C4 / C5) <!-- [2026-12-06 01:23 PM Johnny Chu - Chu Hoàng Anh] UIF-OS-3 --> |
| UIF-KT-2 | open-ketoan | sáu test luồng vàng + ca âm + fixture (UIF-L1) | W2 | ☐ |
| UIF-KT-3 | open-ketoan | `keys` + `document_links` trên bản ghi vòng đời; UIF-AT15 | W2 | ☐ |
| UIF-KT-4 | open-ketoan | rà 0205 một dòng nhiều thẻ + giá vốn đổi sau ghi tăng | W2 | ☐ |
| UIF-OS-4 | open-silk | Lifecycle Policy: guard, `link`, `keys`, outbox, idempotency | W3 | ☑ cổng ghi `recordItemSteps` (#357), `core.item.journey` (#359), hướng dẫn + sự kiện bước (#369) <!-- [2026-12-06 01:23 PM Johnny Chu - Chu Hoàng Anh] UIF-OS-4 --> |
| UIF-OS-5 | open-silk | trường tuỳ biến + form / danh sách / nhập xuất / MCP tự sinh | W3 | ☑ lõi (#371) + bảng / xuất .xlsx / nhập hàng loạt (#380), chuẩn 1.2.0; màn hình thuộc lane I <!-- [2026-12-06 10:11 AM Johnny Chu - Chu Hoàng Anh] UIF-OS-5 --> |
| UIF-OS-6 | open-silk | template khai sáu hồ sơ; thử UIF-AT01 (0 mã, 0 DDL) | W3 | ◐ template xong (open-silk #377, 8/8 PG thật); chưa thử trên app thật <!-- [2026-12-06 10:11 AM Johnny Chu - Chu Hoàng Anh] UIF-OS-6 --> |
| UIF-P-4 | bizcity-platform | phiếu nghiệm thu UIF + BAN-GIAO khi có app đạt UIF-L1 | W4 | ◐ phiếu [50-PHIEU-NGHIEM-THU-UIF.md](50-PHIEU-NGHIEM-THU-UIF.md) có, phần lõi đã điền (open-silk #391); phần app + BAN-GIAO chờ app đạt UIF-L1 <!-- [2026-12-06 06:00 PM Johnny Chu - Chu Hoàng Anh] UIF-P-4 --> |
