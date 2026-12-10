# NC-008 · 20 — Ma trận khoảng trống

<!-- [2026-11-28 10:15 PM Johnny Chu - Chu Hoàng Anh] NC-008 W0 — gap matrix 16 danh mục × 3 app + năng lực ba trụ × repo; nguồn: 10-AUDIT. -->

## Ký hiệu

**Cột "Kế toán / Cake / Kiot"** ghi hiện trạng ở repo đó. Các ký hiệu dùng:

| Ký hiệu | Nghĩa |
|---|---|
| ● | có bảng + mã chạy |
| ◐ | có một phần, hoặc chỉ có lược đồ |
| ○ | chỉ có tài liệu |
| — | không có |

**Cột "Lõi làm gì"** dùng bốn động từ:

| Động từ | Nghĩa |
|---|---|
| **Rút** | lấy mã đang chạy ở một app lên lõi, không viết mới |
| **Mới** | lõi viết mới |
| **Adapter** | giữ mã app, lõi cấp cổng hoặc adapter |
| **Bỏ** | bỏ bản riêng sau khi chuyển xong |

**Cột "Chủ"** theo R-CHAIN-0 (NC-007 §0). Đây là chủ khi chuỗi **có kế toán**. App đứng riêng thì app là chủ cục bộ cho tới lúc nối (ADR-P3).

## 1. Danh mục (brief §3.1) × app

| # | Danh mục | Định danh trên dây (đề xuất) | Chủ | Kế toán | Cake | Kiot | Lõi làm gì | Rủi ro | Mã kiểm |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Hàng hoá | `item_id` ULID | KT | ● `items` | ◐ `catalog_items` (ULID riêng + `ext_id`) | — | **Mới** `defineAxis('item')`: bảng bản sao theo khuôn spine §3, resolver, feed đọc | Cake đang sinh ULID riêng ⇒ cần ánh xạ, không đổi ID | MD-01, MD-07 |
| 2 | Mã hàng, barcode | `item_codes{kind,code,valid_from}` — **không phải ID** | KT | ● chỉ thêm, có hiệu lực | ◐ `catalog_item_codes` | — | **Rút** kiểu `item_codes` (đã ở contracts) + kiểm chồng hiệu lực | barcode trùng giữa hai hàng | MD-01 |
| 3 | Nhóm hàng | `class{kind,code}` (ngành → nhãn → nhóm) | KT | ● `item_classes` | ◐ `catalog_categories` (3 cấp, theo `code`) | — | **Rút** feed trục `item_classes` (chưa có trong feed kế toán) | luật SKU chỉ kế toán cấp (R-CAT-1) | MD-07 |
| 4 | Thương hiệu | `class{kind:'brand'}` | KT | ◐ là một `kind` của `item_classes` | — | — | không bảng riêng; đi chung #3 | brief tách `brand_id` — đề xuất **không** tách | — |
| 5 | ĐVT | `uom` code | KT | ● `unit_names` | ◐ đi theo hàng | — | đi chung payload hàng (spine §2) | — | MD-02 |
| 6 | Quy đổi ĐVT | `units[{uom,ratio}]` trên hàng | KT | ● `product_units` | ◐ `catalog_item_units` | — | **Rút** `dvt.ts` (đã ở contracts) + **snapshot tỷ lệ trên dòng chứng từ** | đổi 12 → 10 làm sai quá khứ nếu không snapshot | MD-02 |
| 7 | Biến thể | **mỗi biến thể = một `item_id`** + `parent_item_id` (Q-NC6-3) | KT | ◐ `item_variant_kinds`, `parent_item_id` | — | — | không thêm `variant_id` | brief ghi `variant_id` — đề xuất **không** tạo | MD-01 |
| 8 | Combo | `combo_id` + `combo_version` (≠ `item_id`, ADR-0035) | KT | ○ Policy Registry, **chưa có bảng** | — | — | **chưa vào lõi**: chờ kế toán PHASE-037 có mã (R-PLAT-3) | combo không có chủ dữ liệu chạy | MD-03 |
| 9 | Đối tác | `partner.code` (+ `uid dt_…`); **không** `partner_id` bigint | KT | ● `partners` (bigint + uid) | ◐ `contact_links(kind=partner)` | — | **Rút** `entity_codes` + feed; **sửa** feed trả `id` bigint (Q-NC8-7) | khoá bản sao theo bigint | MD-01, SYNC-05 |
| 10 | Cơ cấu tổ chức | `org_unit_code` (NC-007 Q-NC6-1) | KT | ● `org_units`, `accounting_units` | — | — | **Mới** trục `org_unit` trong spine 1.3 + feed cây | spine chưa có trục này | MD-04 |
| 11 | Chi nhánh | `branch_code` (+ `uid cn_`) | KT | ● `branches` (cây) | ◐ `tenant_links.branch_code` | ◐ `kiot_branches` (số tự tăng) | là **loại nút** của cây #10, không bảng riêng ở lõi | Kiot ID số tự tăng | MD-04 |
| 12 | Cửa hàng | `tenant` (slug) + `ledger_ref{book, org_unit_code}` | open-setup / KT | ● cài đặt 0180 | ● `tenant_links` | ◐ `kiot_tenants` | không bảng; theo spine 1.2 + NC-007 | nhầm tenant / pháp nhân / sổ (AUDIT §5.2-5) | E2E-03 |
| 13 | Kho | `warehouse.code` (+ `uid kho_`) | KT | ● `warehouses` (mã duy nhất **toàn tenant**) | — | ◐ `kiot_warehouses` | **Mới** feed trục `warehouses` (chưa có) | — | MD-04 |
| 14 | Phân kho | = kho con (ADR-0035) | KT | ● | — | — | không tách `location_id` | brief ghi `location_id` — **không** đồng nhất với bin | MD-04 |
| 15 | Lô hàng | `lot{item_id, lot_no, exp}` | **app kho** (Inventory Engine) | ● `item_lots` | khi cần | ○ | lõi chỉ chuẩn hoá **tham chiếu** `LotRef`, không bảng | lô do vận động kho sinh | MD-03 |
| 16 | Kênh bán | `channel.code` (namespace provider) | app bán (POS / Kiot / Cake) | ◐ `mod_pos.sale_channels` | ● `channel_accounts` (kênh chat) | — | chưa vào lõi; **hai nghĩa khác nhau** (kênh bán ≠ kênh chat) | trùng tên khái niệm | — |

**Kết luận bảng 1:**
- 10 / 16 danh mục đã có chủ dữ liệu chạy ở kế toán.
- Lõi chỉ cần **4 cơ chế**:
  1. khai báo trục + bảng bản sao;
  2. feed;
  3. ánh xạ;
  4. snapshot trên dòng chứng từ.
- Khi đó cả 16 danh mục dùng chung bốn cơ chế, **không** cần 16 bảng ở lõi.
- **Ba đề xuất nói "không" với brief:**
  - không `variant_id` (theo Q-NC6-3);
  - không `brand_id` (là `kind` của nhóm);
  - không đồng nhất `location_id` với phân kho.

## 2. Năng lực ba trụ × repo

| Năng lực | Lõi có | Kế toán có | Cake có | Kiot có | Đích ở lõi | Động từ | Việc (phase hiện có) |
|---|---|---|---|---|---|---|---|
| **Danh mục chung** | | | | | | | |
| sinh ULID | — (chỉ regex) | ● | ● `newUlid()` riêng | ● PHP | `newId(kind)` một chỗ + vector | Rút (Cake) | PHASE-004 W2 |
| khai báo trục (`defineAxis`) | — | — | — | — | registry trục: chủ, khoá, cột chủ, payload schema | Mới | mới (W2) |
| bảng bản sao chuẩn | — | — | ◐ `ext_*` trên 3 bảng | ○ `kiot_catalog_mirror_*` | `<axis>_replica` sinh từ `defineAxis` (tenant, id, code_at, payload, source, source_version, content_hash, synced_at) | Mới | mới (W2) |
| ánh xạ định danh | — | ◐ `merged_into_item_id` | ◐ `ext_*` + `contact_links` | ○ `kiot_links` | **`entity_links`** chung (ADR-P6) | Rút (khuôn Kiot) | mới (W2) |
| mã có phiên bản | ◐ kiểu `entity_codes` | ● `item_codes`, `entity_codes` | ◐ | — | kiểu + kiểm chồng hiệu lực | Rút | có sẵn ở contracts |
| sổ ghi chủ dữ liệu | — | — | ◐ `tenant_links.catalog_source` | ◐ `kiot_tenants.catalog_source` | `data_authority(axis, scope, owner_instance, epoch, state)` (ADR-P3) | Mới | mới (W2) |
| đề xuất từ app (proposal) | — | ○ `catalog.proposal` (NC-007 R-CAT-4) | ◐ `push_status` | — | loại chứng từ `catalog.proposal` trên spine (quản) | Mới trên spine | NC-007 |
| meta / thuộc tính mở rộng | — (P4 = 1) | ● `entity_attributes` | ● 0103 `entity_meta` | — | **Rút** 0103 của Cake | Rút | PHASE-003 S003-2 · Cake PHASE-019 |
| khung kiểm danh mục | — | ● conformance A / B | ◐ `catalogWriteGate` | ○ | `defineValidator(axis)` + mã lỗi `IN-*` | Rút (kế toán) | mới (W2) |
| **Chứng từ** | | | | | | | |
| đầu phiếu + 6 nhóm | ● | ● (0158 trigger) | ● qua spine | — | giữ | — | — |
| quản / phản chiếu | ● | ◐ (trigger = phản chiếu ngầm) | ● phản chiếu | — | **đưa vào chuẩn DOCUMENT 1.6** | chuẩn | mới (W3) |
| phiên bản nối đầu phiếu | ◐ (`saveVersion` không được gọi) | ● | — | — | `transition` / `mirror` gọi `saveVersion` + tăng `version` khi băm đổi | sửa | PHASE-004 W4 |
| `doc_no` duy nhất | — (chỉ chỉ mục) | ● | — | — | UNIQUE `(tenant, doc_type, doc_no)` có điều kiện | sửa | mới (W3) |
| liên kết + vai | ● 9 vai | ● 9 vai | — | ○ | **khoá enum 9 vai**; NC-007 `supersedes` / `attachment` đổi sang `replaces` / `attachesTo` | chuẩn | mới (W3) |
| tham chiếu chờ (pending ref) | — | — | — | — | `document_links.state pending\|resolved` + đối soát | Mới | mới (W3) |
| snapshot danh mục trên dòng | — | ● (dòng chứng từ giữ mã / tỷ lệ) | ◐ `lines` jsonb | — | kiểu `LineSnapshot{item_id, code_at, uom, ratio, item_version}` | Rút | mới (W3) |
| ranh giới sổ cái | — | ● intake + cách ly + khoá kỳ | gọi REST | ○ `kiot_ledger_exports` | **không vào lõi** (sổ cái thuộc kế toán); lõi chỉ có `defineIntake` khi ≥ 2 sổ | Adapter | NC-006 R-LG-5 |
| **Đồng bộ** | | | | | | | |
| outbox gửi đi | ● `event_outbox` | ● (0039) | ◐ ba hàng chờ riêng | ○ chép 0039 | giữ lõi; Cake bỏ ba hàng chờ | Bỏ (Cake) | PHASE-004 W5-5 · PHASE-002 S002-7 |
| sổ nhận (inbox) | — | ◐ `event_consumptions` | ◐ `order_request_events` PK | ○ | **`event_inbox`** (ADR-P5) | Rút (kế toán) | PHASE-004 W5-2 |
| phong bì sự kiện | ◐ | ● | ✗ (pos-events riêng) | ○ | `bizcity_event@1` 1.4: bỏ `tenantId`, thêm `source_instance`, `authority_epoch`, `entity_version` | chuẩn | PHASE-004 W5-1 |
| changefeed (phía chủ) | — | ● `/api/v1/sync/:axis` | — | — | **`registerSyncFeed(axis)`** rút từ `sync.service.ts` kế toán | Rút | PHASE-002 S002-3 · W5-3 |
| nhật ký thay đổi + con trỏ snapshot | — | — (dùng `updated_at`) | — | — | `sync_changes(xid)` + con trỏ mang `pg_current_snapshot()` (Q-NC8-4) | Mới | mới (W4) |
| con trỏ bền phía nhận | — | — | ◐ `feed_cursor` jsonb chưa dùng | ○ `kiot_sync_cursors` | `sync_cursors(peer, axis, cursor, as_of, last_ok_at)` | Mới | mới (W4) |
| snapshot + mốc | — | ◐ (`since` rỗng) | — | — | `since=` rỗng ⇒ `meta.snapshot_as` (con trỏ mang snapshot giao dịch của lúc chụp); sau đó feed từ con trỏ đó | Mới | mới (W4) |
| digest đối soát | — | ◐ `{id,version}` | — | ○ | `{id, version, hash}` + digest vùng | sửa chuẩn | `defineReconciler` W5-4 |
| đẩy / kéo | ● webhook HMAC | ● | ◐ | — | đẩy = tín hiệu; kéo = nguồn sự thật | chuẩn | W5-3 |
| discovery | — | — | ◐ URL + khoá theo tenant | — | danh bạ instance ở open-setup; app cache | Mới (open-setup) | open-setup C7 · Cake S019-8 |
| chuyển chủ (`local → ketoan`) | — | — | — | — | giao thức 7 bước (ADR-P3) | Mới | mới (W4) |
| màn điều hành đồng bộ | — | ◐ "Kiểm khớp" (NC-007) | — | — | màn chung trong web-shell | Mới | PHASE-003 + W6 |

## 3. Nhìn theo người chịu

| Repo | Phải làm cho ba trụ | Không làm |
|---|---|---|
| bizcity-platform | sửa SPINE 1.3 (trục `org_unit`, `warehouse`, `class`; một đường feed; `version` số nguyên; digest có hash), MASTER-DATA 1.2, EVENT 1.4, DOCUMENT 1.6 (quản / phản chiếu, vai khoá, pending), **mới `bizcity_sync@1`** (con trỏ, mốc, inbox, chuyển chủ); vector + bộ kiểm SC-SYNC-* | không có mã chạy |
| open-core | `defineAxis`, bảng bản sao sinh tự động, `entity_links`, `data_authority`, `registerSyncFeed` (rút từ kế toán), `sync_changes`, `sync_cursors`, `event_inbox`, `defineReconciler`, nối `saveVersion`, pending ref, UNIQUE `doc_no` | không bảng hàng / ĐVT / đối tác; không sổ cái |
| open-ketoan | chuyển sang open-core (sau khi gỡ B1); đăng ký feed bằng `registerSyncFeed`; sửa ID trên dây; feed thêm `warehouses`, `item_classes`, `org_units`; phát `partner.changed` | không duy trì platform riêng lâu dài |
| open-cake | bỏ ba hàng chờ ⇒ outbox lõi; `pos-events` ⇒ `bizcity_event@1` + `event_inbox`; `ext_*` ⇒ `entity_links` + bảng bản sao; bật kéo feed theo `tenant_links` | không tự dựng feed / outbox |
| open-kiot | ADR mới: theo `bizcity_sync@1` bằng PHP; `kiot_links` khớp `entity_links`; chạy bộ kiểm hộp đen | không bắt buộc chuyển TS |
| bizcity-open-setup | `Bizcity App Instance` (C7) + API đọc danh bạ (chỉ cấu hình, không trên đường ghi) | không đứng giữa giao dịch |
