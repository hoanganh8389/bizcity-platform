# Bảng việc

<!-- Tệp sinh tự động bởi bizcity-platform tools/bang-viec.mjs (R-STD-DLV-6) — không sửa tay; đổi trạng thái ở checklist / README của phase rồi sinh lại. -->

> **Tệp sinh tự động — không sửa tay.** Sinh lại: `node ../bizcity-platform/tools/bang-viec.mjs --repo . --write` · ngày sinh 2026-12-05

| Cột | Số việc |
|---|---|
| Đang làm / có mã | 4 |
| Bị chặn | 0 |
| Chưa làm | 35 |
| Hoãn | 0 |
| Xong | 11 |
| Huỷ | 0 |
| Đã chuyển | 0 |
| Theo dõi ở repo khác | 0 |
| **Tổng** | **50** |

## Theo phase

| Phase | Trạng thái phase | Xong | Đang / có mã | Bị chặn | Chưa làm | Tổng |
|---|---|---|---|---|---|---|
| [PHASE-001-LUONG-DON-CRM-POS-KE-TOAN](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/) | Đang làm / có mã | 5 | 0 | 0 | 28 | 33 |
| [PHASE-002-UNIVERSAL-ITEM-FRAMEWORK](PHASE-002-UNIVERSAL-ITEM-FRAMEWORK/) | Đang làm / có mã | 6 | 4 | 0 | 7 | 17 |

## Đang làm / có mã (4)

| Mã | Phase | Việc |
|---|---|---|
| [UIF-OS-T](PHASE-002-UNIVERSAL-ITEM-FRAMEWORK/CHECKLIST.md#L14) | PHASE-002-UNIVERSAL-ITEM-FRAMEWORK | máy kiểm UIF của lõi tools/kiem-uif.mjs (bằng chứng cho Trust Engine; không sửa rubric) — open-silk#344, **chờ merge** <!-- [2026-12-05 09:… |
| [UIF-KT-1](PHASE-002-UNIVERSAL-ITEM-FRAMEWORK/CHECKLIST.md#L16) | PHASE-002-UNIVERSAL-ITEM-FRAMEWORK | bizcity.item-lifecycle.json: ánh xạ DM20 + keys, --strict ĐẠT (UIF-L0) — đã giao: [open-ketoan#928](https://github.com/hoanganh8389/open-ke… |
| [UIF-OS-2](PHASE-002-UNIVERSAL-ITEM-FRAMEWORK/CHECKLIST.md#L17) | PHASE-002-UNIVERSAL-ITEM-FRAMEWORK | Item Type Registry trên Common Catalog — xong: registry trong tiến trình (#339) + con trỏ cc_items.type_key / type_version (#343, không bản… |
| [UIF-OS-3](PHASE-002-UNIVERSAL-ITEM-FRAMEWORK/CHECKLIST.md#L18) | PHASE-002-UNIVERSAL-ITEM-FRAMEWORK | Capability Registry + chặn ở server — xong ở mức registry trong tiến trình (assertItemCapability, #339); chưa gắn vào action vật phẩm thật |

## Chưa làm (35)

| Mã | Phase | Việc |
|---|---|---|
| [LD-PLAT-4](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L14) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | bizcity-platform |
| [LD-KT-1](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L15) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | scope stock:read |
| [LD-KT-2](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L16) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | GET /api/v1/inventory/availability (onHand, pendingOut, held, available) |
| [LD-KT-3](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L17) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | MCP kt_stock |
| [LD-KT-4](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L18) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | phiếu bán lưu links về pos.order |
| [LD-KT-5](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L19) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | pos.order.create nhận nguồn đơn chờ (shop React) |
| [LD-OPB-1](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L20) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | open-pos-backend |
| [LD-OPB-2](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L21) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | open-pos-backend |
| [LD-OPB-3](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L22) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | open-pos-backend |
| [LD-OPB-4](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L23) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | open-pos-backend |
| [LD-OPB-5](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L24) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | open-pos-backend |
| [LD-OPB-6](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L25) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | open-pos-backend |
| [LD-OPB-7](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L26) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | open-pos-backend |
| [LD-OP-1](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L27) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | danh sách đơn đã xác nhận ở quầy (mockup trước) |
| [LD-OP-2](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L28) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | bàn giao vận chuyển ⇒ ghi nhận bằng đường bán có sẵn (legacy + React) |
| [LD-OP-3](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L29) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | giao xong / hoàn hàng |
| [LD-OP-4](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L30) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | trạng thái giao + sự kiện shipped / delivered / returned |
| [LD-BR-1](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L31) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | open-ketoan-bridge |
| [LD-BR-2](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L32) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | open-ketoan-bridge |
| [LD-BR-3](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L33) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | open-ketoan-bridge |
| [LD-CAKE-1](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L34) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | cake.order_request (= S010-1) |
| [LD-CAKE-2](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L35) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | đọc tồn Kế Toán ở màn chọn hàng (mockup trước) |
| [LD-CAKE-3](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L36) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | gửi đơn sang POS (outbox, cấu hình kết nối) |
| [LD-CAKE-4](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L37) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | nhận sự kiện POS ⇒ Contact 360 (= S010-5) |
| [LD-CAKE-5](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L38) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | RC-ORDER-1 + RC-ORDER-3 (= S010-6) |
| [LD-CRM-1](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L39) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | adapter open_pos |
| [LD-CRM-2](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L40) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | webhook sự kiện POS ⇒ bizcity_ocrm_events |
| [LD-CRM-3](PHASE-001-LUONG-DON-CRM-POS-KE-TOAN/CHECKLIST.md#L41) | PHASE-001-LUONG-DON-CRM-POS-KE-TOAN | bỏ tồn nhập tay khi đã nối Kế Toán |
| [UIF-KT-2](PHASE-002-UNIVERSAL-ITEM-FRAMEWORK/CHECKLIST.md#L19) | PHASE-002-UNIVERSAL-ITEM-FRAMEWORK | sáu test luồng vàng + ca âm + fixture (UIF-L1) |
| [UIF-KT-3](PHASE-002-UNIVERSAL-ITEM-FRAMEWORK/CHECKLIST.md#L20) | PHASE-002-UNIVERSAL-ITEM-FRAMEWORK | keys + document_links trên bản ghi vòng đời; UIF-AT15 |
| [UIF-KT-4](PHASE-002-UNIVERSAL-ITEM-FRAMEWORK/CHECKLIST.md#L21) | PHASE-002-UNIVERSAL-ITEM-FRAMEWORK | rà 0205 một dòng nhiều thẻ + giá vốn đổi sau ghi tăng |
| [UIF-OS-4](PHASE-002-UNIVERSAL-ITEM-FRAMEWORK/CHECKLIST.md#L22) | PHASE-002-UNIVERSAL-ITEM-FRAMEWORK | Lifecycle Policy: guard, link, keys, outbox, idempotency — xong: kiểm chuyển hợp lệ (itemTransition); chưa: ghi document_links + keys lên b… |
| [UIF-OS-5](PHASE-002-UNIVERSAL-ITEM-FRAMEWORK/CHECKLIST.md#L23) | PHASE-002-UNIVERSAL-ITEM-FRAMEWORK | trường tuỳ biến + form / danh sách / nhập xuất / MCP tự sinh |
| [UIF-OS-6](PHASE-002-UNIVERSAL-ITEM-FRAMEWORK/CHECKLIST.md#L24) | PHASE-002-UNIVERSAL-ITEM-FRAMEWORK | template khai sáu hồ sơ; thử UIF-AT01 (0 mã, 0 DDL) |
| [UIF-P-4](PHASE-002-UNIVERSAL-ITEM-FRAMEWORK/CHECKLIST.md#L25) | PHASE-002-UNIVERSAL-ITEM-FRAMEWORK | bizcity-platform |
