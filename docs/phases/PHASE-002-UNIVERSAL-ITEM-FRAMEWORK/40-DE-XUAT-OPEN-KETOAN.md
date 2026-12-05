# PHASE-002 · 40 — Đề xuất bàn giao cho open-ketoan (UIF-KT-1…4)

<!-- [2026-12-05 08:30 PM Johnny Chu - Chu Hoàng Anh] UIF-P-5 -->

> **Đây là đề xuất của open-platform**, không phải việc đã làm ở open-ketoan. Open-ketoan là lane nghiệp vụ kế toán; họ nhận, sửa và tự giữ chỗ trong CLAIMS của họ. Nguồn đọc: open-ketoan `origin/main` (đã fetch 2026-12-05): migration `0201`, `0205`, `0206`, tài liệu nghiệp vụ `40`, tiêu đề commit / PR của Nguyễn Văn Thủy và các lane khác. **Chưa chạy lại test của open-ketoan** — cột "Có?" dưới đây là *theo tài liệu / migration*, không phải kết quả chạy.
> **Tệp khai nháp:** [`de-xuat/open-ketoan.item-lifecycle.json`](de-xuat/open-ketoan.item-lifecycle.json) — chép vào gốc repo open-ketoan thành `bizcity.item-lifecycle.json` (bỏ dòng `$comment`).

## 1. UIF-KT-1 — ánh xạ DM20 → hồ sơ vàng

| DM20 (`item_classes` kind=type) | `nature` hiện có | Loại UIF đề xuất | Hồ sơ vàng |
|---|---|---|---|
| HANG-BAN | goods | `ketoan.hang_ban` | `goods` |
| QUA | goods | `ketoan.qua` | `goods` |
| VAT-TU | goods | `ketoan.vat_tu` | `consumable` |
| TRUNG-BAY | goods | `ketoan.trung_bay` | `tool` |
| CCDC | goods | `ketoan.ccdc` | `tool` |
| TAI-SAN | goods | `ketoan.tai_san` | `fixed_asset` |
| DICH-VU | service | `ketoan.dich_vu` | `service` |
| *(chưa có)* | — | — | `raw_material` — **không khai** (xem dưới) |

**Đo bằng bộ kiểm** (chạy ở repo này): `node tools/item-lifecycle-check.mjs --app <tệp> ` ⇒ **ĐẠT** (0 chặn, 8 cảnh báo: 7 loại chưa trỏ test, 1 chưa phủ `raw_material`). `--strict` ⇒ **KHÔNG ĐẠT** đúng một chỗ: `raw_material`. Cố ý để vậy: khai `raw_material` khi chưa có module sản xuất (`produce`, lệnh sản xuất) là tuyên bố sai. Khi open-ketoan có loại nguyên vật liệu + module sản xuất thì thêm loại extends `raw_material`.

Ranh giới (chủ chốt 2026-12-05): `purchase_purpose_code`, `issue_purpose_code`, `follow_up`, tài khoản đối ứng **ở lại open-ketoan** (`stock_purposes`); khung chỉ biết `purpose` là một định danh trên bản ghi. Không đổi tên, không bỏ loại DM20 đang chạy.

## 2. Định danh bản ghi (`keys`) — open-ketoan đã có gì (theo migration)

| Khoá UIF | Chỗ có sẵn ở open-ketoan | Tình trạng |
|---|---|---|
| `tenant`, `item_id`, `qty`, `uom` | `ledger_lines.item_id`, `inventory_movements`, `assets.item_id` (0205) | có (R-ITEM, tài liệu 40) |
| `doc_ref` | `document_links` (0045…); `assets.source_event_id / source_line_no / source_doc_no` (0205) | có |
| `location` | kho / chi nhánh; `assets.holder_location` (0206) | có |
| `holder` | `assets.holder_employee_code / holder_department_code` (0206) | có |
| `asset_id` | `assets.id` | có |
| `lot` | `item_lots` (0098), `inventory_lot_moves` | có theo tên bảng; chưa kiểm nối với từng hồ sơ |
| `purpose` | mục đích trên phiếu (`stock_purposes`); `assets.usage_purpose_code` | có một phần — chưa trên mọi bản ghi vòng đời |
| `type_version` | **không có** (không thấy cột) | **thiếu** — cần cột / ảnh chụp phiên bản loại khi chứng từ xác nhận (R-STD-UIF-8) |
| `serial` | **không thấy** kho serial theo từng đơn vị (chỉ cờ `item_classes.track_identifier`; thẻ `assets` là một đơn vị một thẻ) | **thiếu** cho `tool` / `fixed_asset` nếu cần serial riêng |
| `acceptance_ref` (dịch vụ) | chưa thấy | **thiếu**; dịch vụ đang chỉ "không ghi kho" |
| `production_order` | không có module sản xuất | thiếu — cùng lý do `raw_material` |

## 3. UIF-KT-2 — sáu luồng vàng: đã có gì theo tài liệu 40 (cần xác minh bằng chạy)

| Hồ sơ | Đường vàng | Có theo tài liệu / commit | Chưa thấy / cần kiểm |
|---|---|---|---|
| `goods` | mua → nhập kho → tồn → bán | mua + mục đích (MH11, `muc-dich-mua-8`), nhập kho / tồn, bán (NT-BH), chuyển kho (MH19), trả NCC (MH06), trả / đổi (NT-BH-068…071) | **khách trả → kiểm → nhập lại**; đổi SKU giữa vòng đời cùng `item_id` (đã có ở ITEM-MASTER, chưa thấy test theo hồ sơ) |
| `service` | mua → nghiệm thu → sử dụng | mục đích mua dịch vụ; dịch vụ không ghi kho (NT-BH-035) | **nghiệm thu từng phần**, điều chỉnh; không có `acceptance_ref` |
| `consumable` | mua → nhập → tồn → tiêu hao | mục đích xuất dùng (`issue_purpose`), chuyển kho | **thu hồi phần chưa dùng**; chặn thu hồi phần đã tiêu hao (UIF-NEG-CONS-1) |
| `tool` | mua → nhận → cấp phát → điều chuyển → thu hồi → thanh lý | ghi tăng từ chứng từ mua (0205), cấp phát / thu hồi (0206, `the-nguoi-giu`), điều chuyển / ghi giảm "có từ trước" | **chặn cấp phát một đơn vị đang có người giữ** (UIF-NEG-TOOL-1); thu hồi về kho hàng bán không qua chứng từ chuyển mục đích (UIF-NEG-TOOL-3) |
| `fixed_asset` | mua → nghiệm thu → ghi tăng → sử dụng → điều chuyển → thu hồi → thanh lý | ghi tăng (0205), người giữ (0206), khấu hao, thanh lý, chuyển mục đích hàng kho → TSCĐ (B6) | **một dòng mua nhiều thẻ** (0205 ép *một dòng một thẻ* — UIF-AT06, Q-UIF-5); giá vốn xuất kho đổi sau ghi tăng (tài liệu 40 ghi là giới hạn, chưa tự đồng bộ) |
| `raw_material` | …→ xuất dùng → sản xuất | — | không có module sản xuất: ghi **chặn**, không giả PASS |

## 4. Việc đề nghị (khớp CHECKLIST UIF-KT-*)

1. **UIF-KT-1:** chép tệp khai; `item-lifecycle-check --app bizcity.item-lifecycle.json` ĐẠT; sổ nợ R-STD-UIF-4. *Không cần sửa mã nghiệp vụ.*
2. **UIF-KT-2:** với từng hồ sơ, một test chạy đường vàng + các ca âm `negatives` trong [`golden-profiles.json`](../../../schema/item-lifecycle/golden-profiles.json) trên PostgreSQL thật; trỏ vào `tests`. Ưu tiên theo giá trị / rủi ro: `tool` + `fixed_asset` (đã có nhiều mảnh), rồi `goods`, `consumable`, `service`.
3. **UIF-KT-3:** bổ sung `type_version` (và `purpose`, `acceptance_ref` nếu giữ dịch vụ) lên bản ghi vòng đời; mỗi bước sau bước đầu ghi `document_links` đúng vai; migration additive + backfill idempotent. Truy ngược thanh lý → mua (UIF-AT15).
4. **UIF-KT-4:** rà khoá `assets_nguon_duy_nhat` (0205) với một dòng mua nhiều đơn vị; quyết định theo Q-UIF-5 (bảo toàn số lượng + giá trị, chứng từ điều chỉnh khi giá vốn đổi). **Chạy thật trước khi kết luận.**

Open-ketoan có thể **không đồng ý** một ánh xạ hoặc một khoá (ví dụ `TRUNG-BAY` là `tool` hay `consumable`): ghi lý do vào PR của họ và sửa tệp khai; nếu cần đổi hồ sơ vàng thì PR về bizcity-platform trước (R-PLAT-6).
