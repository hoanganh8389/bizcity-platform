# NC-008 · 10 — Audit hiện trạng ba trụ

<!-- [2026-11-28 10:15 PM Johnny Chu - Chu Hoàng Anh] NC-008 W0 — audit đọc mã origin/main sáu repo (SHA ở README §2); chỉ đọc, không chạy test mới. -->

## Cách đọc

- Đường dẫn tính từ gốc repo.
- **[SL]** = suy luận của người audit. Mọi dòng khác là **sự thật** đọc trực tiếp từ tệp.
- "Mức" lấy từ `open-core/docs/scoreboard/SCOREBOARD.md` (thang 0–4).

---

## 1. open-core `78095d6` — lõi 0.5.0

### 1.1 Gói và chiều phụ thuộc
- **Hai gói:**
  - `@bizcity/contracts`: chỉ phụ thuộc `zod` (`packages/contracts/package.json:19-21`).
  - `@bizcity/platform`: phụ thuộc fastify, kysely, pg, jose, otel và contracts (`packages/platform/package.json:17-35`).
  - Chiều đúng: platform → contracts. Không import mã app; luật R-PLAT-1 kiểm bằng `tools/kiem-khung.mjs` (`AGENTS.md:28`).
  - Chưa có `@bizcity/server`, web-shell, ui-kit (`docs/ARCHITECTURE.md:18-20`).
- **Rò kế toán vào lõi:**
  - `packages/platform/src/db/types.ts:2021-2125` khai kiểu ~50 bảng của open-ketoan (items, partners, branches, warehouses, ledger_*…).
  - `packages/platform/src/masterdata/*` truy vấn bảng của open-ketoan (`masterdata/catalog-ensure.ts:16-60`, `default-warehouse.ts:15`).
  - PHASE-004 (nhánh) ghi đây là nợ B-1, B-3…B-5 (`30-RANH-GIOI-CORE.md:10-14`).
- **Migration đặt sai chỗ:** migration thật nằm ở `packages/platform/db/migrations/`; `migrations/core/` chỉ có README — trái R-CORE-3 (`AGENTS.md:35`).

### 1.2 Bảng (0001–0005)
| Nhóm | Có | Không có |
|---|---|---|
| Đơn vị / site | `tenants` (0001:2284, **không RLS**), `users`, `api_keys`, `app_installations`, `module_registry`, `tenant_modules`; site ở CSDL điều khiển riêng (`src/db/site-registry.ts:4-14`) | bảng `workspace`, `instance` |
| Quyền | `tenant_roles`, `tenant_role_rules`, `user_role_assignments`, `policy_registry` | — |
| Meta / bản ghi mềm | `setting_values` (scope hard-code `accounting_unit`, 0001:1884) | `user_meta`, `entity_meta`, `records` (P4 = 1; Cake đang giữ bản riêng 0103) |
| **Danh mục** | — | **không bảng nào**: items, uom, partner, branch, warehouse, category |
| **Chứng từ** | `business_documents`, `document_versions`, `document_links`, `document_attachments`, `document_sequences`, `document_signatures`, `document_activities` (0005:29) | — |
| **Sự kiện / đồng bộ** | `event_outbox` (0001:1050, seq bigserial, `dedupe_key` duy nhất theo tenant :2966, cấm UPDATE :3287), `event_deliveries` (PK consumer + event_id :2700), `action_requests` (idempotency :2595) | **`event_inbox`, nhật ký thay đổi, con trỏ đồng bộ** |
| Kiểm toán | `audit_logs` hash-chain (:3053-3068) | — |

### 1.3 Trụ Chứng từ — mức 4
- **`defineDocumentType`** (`src/core/document-spine.ts:22-55`):
  - Một loại chứng từ có **hoặc** workflow (quản) **hoặc** `mirror.statuses` (phản chiếu), không có cả hai (:43).
  - Sổ đăng ký là Map trong tiến trình (:39).
- **Quản (managed):** `create` cấp số và ghi hoạt động; `update` chỉ khi nháp; `transition` theo `workflow.plan` (:141-192).
- **Phản chiếu (mirror):** `mirror()` upsert đầu phiếu, ghi hoạt động khi trạng thái đổi; `version` do bên gọi đưa (:198-223).
- **Sáu nhóm trạng thái:** draft · pending · approved · in_progress · done · cancelled (`src/core/workflow.ts:25`).
- **Đánh số:**
  - Dạng `<SERIES>-<năm>-<n>` trên `document_sequences` (`src/core/documents.ts:33-40, 81-91`).
  - `doc_no` **không có ràng buộc duy nhất**, chỉ có chỉ mục (0001:2888).
- **Phiên bản:** `saveVersion` băm JSON sắp khoá; băm trùng ⇒ không thêm dòng (`documents.ts:59-109`).
  - **[SL]** Spine **không gọi** `saveVersion` và không tăng `business_documents.version` — đầu phiếu và phiên bản chưa nối.
- **Liên kết:** 9 vai — source, reverses, replaces, settles, attachesTo, ledger, applies, uses, adjusts (`contracts/src/doc-refs.ts:18`; CHECK 0001:731); không có FK sang `business_documents`.
- **Còn thiếu:**
  - spine không phát sự kiện;
  - chưa có hook `document.beforeTransition` (S003-5);
  - chưa có xoá vĩnh viễn (purge);
  - danh sách chưa xuất xlsx / chạy nền (S003-4).

### 1.4 Trụ Danh mục — chưa có
- **Hợp đồng có:**
  - `ItemRef` · `PartnerRef` (theo **mã**, "không partner_id", R-MD-2) · `ContactRef` · `BranchRef` · `UomRef` · `QtyLine` (`contracts/src/spine.ts:16-83`);
  - kiểu item master: `item_id` ULID bất biến, `item_codes` có phiên bản (`contracts/src/item-master.ts`);
  - `entity_codes` / `entity_attributes` chỉ cho partner, branch, warehouse (`contracts/src/entity-codes.ts:11-62`);
  - toán ĐVT (`contracts/src/dvt.ts:1-30`).
- **Không có:**
  - bộ sinh ULID (chỉ có regex; sự kiện dùng `uuidv7()` ở `src/core/events.ts:139`);
  - sổ ghi chủ dữ liệu;
  - brand, variant, combo, lot, channel;
  - bảng ánh xạ.
- **Bảng điểm không có trụ Master Data riêng.**

### 1.5 Trụ Đồng bộ — mức 3 (chỉ chiều gửi)
- **`emitEvent`:** ghi outbox + deliveries trong giao dịch của bên gọi (`src/core/events.ts:153-175`).
- **`dispatchOnce`:**
  - lấy việc bằng `SKIP LOCKED`, thứ tự seq theo `subject`;
  - handler chạy cùng giao dịch với dấu `consumed_at` (:194-308);
  - lùi thời gian khi lỗi, 8 lần rồi `dead`; có `replayEvents`; giữ 90 ngày.
- **Webhook đẩy cho app:** HMAC `t=…,v1=…`, chờ tối đa 5 s (`src/core/apps.ts:85-194`).
- **Không có:**
  - `registerSyncFeed`, route changefeed;
  - con trỏ người nhận, `event_inbox`;
  - `/documents/inbound`, đối soát.
- **Kế hoạch đã có, chưa làm:**
  - PHASE-002 S002-3…7 (`docs/phases/PHASE-002-DONG-DU-LIEU-XUYEN-APP/CHECKLIST.md:11-15`);
  - PHASE-004 W5-1…5 trên nhánh (`CHECKLIST.md:37-41`): `bizcity_event@1` có phiên bản + sổ loại sự kiện · `event_inbox` · đẩy HMAC + kéo `registerSyncFeed` · `defineReconciler` · Cake đi đường chung.
- **Quyết định PHASE-002 đã chốt Q-DD-1…4** (`README.md:38-43`):
  - HMAC theo cặp instance;
  - bên gửi tự thử lại;
  - mỗi đích một dòng outbox;
  - SSO theo app.
- **Đích của chứng từ gửi xuyên app:** `Idempotency-Key = <doc_ref>@<version>`; bên nhận ghi `document_links` vai `source` (`README.md:16, 29`).

### 1.6 Bộ kiểm
- `tools/ma-tran-app.mjs`: kiểm import của open-ketoan / open-cake còn khớp export của lõi (theo tên và theo tsc); `--chay-that` chạy test Cake trên tgz.
- `tools/kiem-luoc-do.mjs`: so lược đồ bảng lõi giữa CSDL chỉ-lõi và CSDL app (cần Postgres).
- Test CSDL **bị bỏ qua khi thiếu `TEST_DATABASE_URL`** (`packages/platform/test/_csdl.mjs:1-8`). Cần chặn ở CI (brief §10: "không skip âm thầm").

---

## 2. open-ketoan `9646cb8` — chủ danh mục, sổ cái

### 2.1 Chưa dùng open-core
- **Gói local:**
  - `packages/platform` là `@bizcity/platform` **0.1.0**, phụ thuộc `@ketoan/contracts` 0.1.0;
  - lockfile trỏ workspace (`package-lock.json:577-579, 1315-1317`);
  - không gói nào dùng `@bizcity/contracts`.
- **Canon tự ghi bản local đã cũ:** sửa nền ⇒ PR open-core trước; phần kế toán trong lõi sẽ dời về (`docs/00-CANON.md:275, 284`).
- **Điểm chặn R-FLOW** (`docs/phases/CLAIMS.md`):
  - **NT-HT-003** (đang làm từ 2026-11-17, :59) giữ `core/auth.ts`, `core/actions.ts`, `authz/*`, `module-sdk/**`, `contracts/src/enums.ts`, `apps/api/src/app.ts`;
  - NT-MH-011 giữ `core/http.ts`;
  - NT-BH-061 giữ `contracts/src/documents.ts` + ledger intake.
  - **[SL]** Thay `packages/platform` bằng bản phát hành open-core sẽ đè ba claim này ⇒ phải trả claim hoặc có PR khoá thiết kế trước. Đây là lý do open-core PHASE-001 S001-6 đang ⛔.

### 2.2 Danh mục (mô hình đầy đủ nhất trong hệ)
| Thực thể | Bảng | ID | Duy nhất | Hiệu lực / ngừng | Gộp |
|---|---|---|---|---|---|
| Hàng | `items` | ULID PK (0065:34-35) | — | `status draft/active/retired`, `retired_at` | `merged_into_item_id` (0068:6, 16-19) |
| Mã hàng / barcode | `item_codes` | bigint | `(tenant, kind, code, valid_from)` (0065:64); ≤ 1 hàng / mã / ngày | chỉ thêm; chỉ được đóng `valid_to` | — |
| Phân loại | `item_classification` | — | `(tenant, item, valid_from)` | theo ngày | — |
| Hàng cũ | `products` | bigint | `(tenant, sku)` (0002:1243) | — | — |
| Nhóm / nhãn / ngành | `item_classes` (`kind ∈ brand, industry, group, type`) | — | `(tenant, kind, code)` | — | — |
| ĐVT | `unit_names` (0014), `product_units` (sku, unit, ratio, item_id) | — | `(tenant, sku, unit)` | — | — |
| Biến thể | `item_variant_kinds` (0092), `items.parent_item_id`, `products.variant_code` | — | — | — | — |
| **Combo** | **không có bảng**; ADR-0035: `combo_id ≠ item_id`, phiên bản combo nằm ở Policy Registry | — | — | — | — |
| Đối tác | `partners` | bigint + `uid dt_<ULID>` | `(tenant, code)` | `is_active` | không |
| Chi nhánh / cây | `branches` (`level`, `parent_id`, `uid cn_`), `org_units` (0062), `accounting_units` | bigint + uid | `(tenant, code)` | `is_active` | không |
| Kho / phân kho | `warehouses` (uid `kho_<ULID>`), phân kho = warehouse (ADR-0035) | bigint + uid | `(tenant, code)` **toàn tenant** | — | — |
| Vị trí / bin | **không có** | | | | |
| Lô | `item_lots`, `inventory_lot_moves` (0098) | — | `(tenant, item_key, lot_no, exp)` | — | — |
| Kênh bán | `mod_pos.sale_channels` (module POS) | — | — | — | — |

- Luật: R-ITEM-0…10 (`docs/rules/RULE-ITEM.md:11-37`); ADR-0017 (ID bất biến, mã có phiên bản), ADR-0018 (ID / mã / phân loại tách ba), ADR-0022 (MDG là nền).
- **[SL]** Bộ luật H-1…H-18 về mã hàng nhắc trong brief **không có trong open-ketoan**; luật SKU nằm ở NC-007 §1 (`ngành 2 + nhãn 3 + nhóm 1 + stt 3`) và ITEM-MASTER của chuẩn.

### 2.3 Chứng từ và ranh giới sổ cái
- **Bốn bảng chung:** `business_documents` (0158:20-39, có trigger từ bảng nguồn), `document_versions`, `document_links`, `document_attachments` (`docs/00-CANON.md:255`).
- **Cửa intake** `bizcity_ledger_intake@1` 1.5.0:
  - `POST /api/v1/documents`, idempotent theo docKey + version (`packages/kernel/src/modules/documents/document.routes.ts:82-99`);
  - `accounting_events UNIQUE(tenant, doc_key)` (0005:546).
- **Cách ly:** `intake_inbox` (0059, ADR-0014).
- **Kiểm chuẩn:** hai cổng A / B (ADR-0019), engine conformance (ADR-0012).
- **Khoá kỳ:** trigger `ledger_entries_period_lock_guard`; sổ cái chỉ thêm (0082:3-13).
- **Sự kiện phát:**
  - **có:** `bizcity.ledger.entry.posted/.reversed`, `bizcity.period.locked/unlocked`, `bizcity.masterdata.catalog.changed` (gộp 5 s, `apps/api/src/modules/catalog/catalog-notify.ts:26`);
  - **khai mà chưa phát:** `bizcity.masterdata.partner.changed`, `.product.changed` (`docs/contracts/BIZCITY-EVENT-v1.md:125-132`).

### 2.4 Changefeed — cái duy nhất đang chạy
- **Route:** `GET /api/v1/sync/:axis?since=&limit≤1000` và `/digest`.
  - Trục: `items | partners | branches`; quyền `catalog:read` (`apps/api/src/modules/sync/sync.routes.ts:4-40`).
  - Con trỏ `<updated_at>|<id>`; dòng ngừng trả `deleted = true`; xoá vật lý không vào feed (`sync.service.ts:4-9`).
  - Trigger `updated_at` + "chạm" `items` khi `item_codes` / `product_units` đổi (0182:23-59).
- **Không có:** feed kho, feed lô, feed đơn vị tính rời.
- **Lệch ID trên dây:** feed trả `id = p.id::text` / `b.id::text` (bigint) cho đối tác / chi nhánh (`sync.service.ts:46, 54`). Trái `bizcity.app.json:28` ("partner_id bigint chỉ nội bộ") và R-MD-2.

### 2.5 Mô hình đơn vị
- **tenant = sổ = pháp nhân** (ADR-0039, **đề xuất**).
- `tenant ↔ blog_id` một-một, khoá ở CSDL (0180, ADR-0037 đã nhận).
- Một CSDL / site (ADR-0036, PHASE-039 0 % mã).
- RLS `bizcity_tenant_visible` (0041).

---

## 3. open-cake `832b218` — người dùng lõi đầu tiên

- **Danh mục riêng (0102):** `catalog_categories`, `catalog_items` (ULID, tự sinh bằng `newUlid()` ở `apps/api/src/runtime.ts:41`), `catalog_item_codes`, `catalog_item_units`, `catalog_price_lists`, `catalog_prices`, `tenant_links`, `contact_links`.
  - **Khối ánh xạ lặp trên ba bảng:** `source local|ketoan`, `ext_id`, `ext_version`, `ext_synced_at`, `push_status`, `push_error` (0102:21-26, 50-55, 102-107).
  - **[SL]** Chỉ là lược đồ: không có mã kéo / đẩy; `tenant_links.feed_cursor` chưa ai đọc / ghi; `push_status` không bao giờ đổi khỏi mặc định.
- **Trên dây:** gửi `{local:'cake:item:<id>', code}` khi chưa có `ext_id` (`packages/contracts/src/catalog/entities.ts:117-118`).
  - Cổng ghi: `catalogWriteGate` (`entities.ts:109`, `apps/api/src/catalog.ts:20-23`).
- **Chứng từ:** `cake.order_request` **phản chiếu** lên spine lõi, cùng giao dịch (`apps/api/src/orders/document.ts:10-26`). Đây là chỗ duy nhất Cake import `document-spine`.
- **Ba hàng chờ gửi tự viết, ba bộ trạng thái:**
  - `order_requests.send_state none|queued|sent`, lùi 1→60 phút (`orders/service.ts:113-138`);
  - `channel_commands.state queued|accepted|rejected|given_up`, 15 s, bỏ sau 10 phút (0106:12, `care/send.ts:5-6`);
  - cột `push_status`.
  - **[SL]** Không cái nào dùng `event_outbox` của lõi.
- **Sự kiện từ cửa hàng:** `POST /ingress/v1/pos-events` (`orders/pos-events.ts`):
  - dedupe theo `ev.id` (`order_request_events` PK), trạng thái chỉ tiến;
  - phong bì `{id,type,occurredAt,tenant,data.docRef}` — **không phải `bizcity_event@1`**.
- **Đối soát đơn RC-ORDER-1:** gửi > 15 phút chưa có sự kiện ⇒ hỏi lại, thiếu thì gửi lại cùng khoá (`service.ts:157`, chạy 5 phút / lần).
- **Đệm trong tiến trình (Map):** tồn kho 60 s (`link.ts:12`), công nợ 5 phút (`partner.ts:12`).
- **Lặp lõi:** máy action riêng (`runtime.ts:95-126`), `storage/` + `files` (0109), lớp mềm (0103). PHASE-019 của Cake định dời lên lõi; S019-3 ⛔.

---

## 4. open-kiot `db0b7c2` và bizcity-open-setup `8a981d2`

### 4.1 open-kiot
- **Nền tảng:** plugin WordPress PHP (ADR-0007 đã nhận; **bỏ `@bizcity/platform` / TS / Postgres**).
  - TS chỉ có ở `packages/retail-contracts` (zod).
  - Không có `bizcity.app.json`.
- **Mã đã có (~1,5 nghìn dòng):** ULID, Decimal, danh mục mã lỗi, intent parser, InventoryProvider (none / bộ nhớ), một route `system/health`.
- **CSDL:** `0001_to_chuc.sql` — `kiot_install` (ULID), `kiot_tenants` (`catalog_source local|upstream`), `kiot_branches`, `kiot_warehouses`, `kiot_registers`.
  - ID là số tự tăng.
  - **Chưa có bảng hàng, ĐVT, giá, đối tác, sổ bán lẻ, outbox.**
- **ADR-0010 (đề xuất)** — sổ bán lẻ năm lớp chép từ open-ketoan:
  - `retail_intents`, `retail_transactions`, `retail_posting_log`, outbox / deliveries / consumptions theo migration 0039 của kế toán, `kiot_audit_logs`.
  - Bộ nối kế toán gồm:
    - **`kiot_links`**: `entity_type item|partner|branch|warehouse|payment_method|tax_code|reason|policy` → `remote_id`, có hiệu lực, chỉ thêm;
    - `kiot_sync_cursors`;
    - `kiot_ledger_exports` (`docKey = kiot:<branchCode>:<kind>:<txn_id>`).
  - **[SL]** `kiot_links` là mô hình ánh xạ tổng quát nhất trong ba repo ⇒ khuôn cho `entity_links` của lõi (ADR-P6).
- **[SL]** Kiot chưa biết open-core: commit cuối 2026-11-17, trước NC-003.
  - Lõi không thể "cài" vào PHP ⇒ phần dùng chung là **hợp đồng + vector + bộ kiểm hộp đen**, không phải mã.

### 4.2 bizcity-open-setup
- **Hiện có:** Frappe app `bizcity_site_manager` — `Bizcity Ketoan Site`, `Provision Job`, `Site Customer`, `Root Domain`, `Settings`.
  - Gọi `bizcity_site_provisioning@1` (`/_sites/v1`) của kế toán; bốn bước `validate, create_database, seed_owner, activate` (`relay.py:20`).
  - `sync_all` hằng giờ.
- **Không có trong mã:** workspace, instance, `product`, `core_version`, capabilities, nạp `bizcity.app.json`, **API để app tìm nhau**.
  - Kế hoạch C7: `Bizcity App Instance` (`AGENTS.md:12-15`).
- **[SL]** Hiện app tìm nhau bằng URL + khoá lưu theo tenant (Cake: `tenant_links.okt_base_url`, `pos_links` niêm phong AES-GCM). Discovery vì vậy phải **không nằm trên đường ghi**: danh bạ chỉ cấp cấu hình ban đầu, sau đó app dùng cấu hình đã lưu.

---

## 5. Chuẩn ở bizcity-platform — chỗ thiếu và chỗ tự mâu thuẫn

### 5.1 Đã có
| Chuẩn | Bản | Nói gì về ba trụ |
|---|---|---|
| `bizcity_spine@1` | 1.2.0 accepted | chủ mỗi trục (:28-38); R-SPINE-1…13; bốn loại bảng chủ / bản sao / outbox / đối soát (:94-99); changefeed `since=<cursor>` (:105-114); **R-SPINE-10: xung đột ⇒ chủ thắng trên cột của chủ, app thắng trên `entity_meta <app>.*`** |
| `bizcity_master_data@1` | 1.1.0 accepted | `GET /api/v1/sync/:axis` + `/digest` (:52-53); con trỏ mờ; **R-MD-1: không đồng bộ hai chiều** (:60) |
| `bizcity_item_master@1` | 0.3 / 0.5-draft (lệch đầu tệp và changelog) | ID bất biến, mã có phiên bản, chỉ thêm |
| `bizcity_document@1` | 1.5.0-draft | 8 vai liên kết; sáu nhóm; 409 `VERSION_CONTENT_MISMATCH` (:178-187); **không có khái niệm quản / phản chiếu** |
| `bizcity_event@1` | 1.3.0-draft | outbox, ít nhất một lần, `event_consumptions` dedupe cùng giao dịch, thứ tự theo subject (:98-105) |
| `bizcity_order_flow@1` | 1.0.0-draft | ORD-6 cùng khoá khác thân ⇒ 409; ORD-18 không lùi trạng thái; RC-ORDER-1…3 |

### 5.2 Tự mâu thuẫn — phải dọn trước khi chuẩn hoá
1. **Ba đường changefeed:** `/api/v1/<trục>` (SPINE:109) · `/api/v1/sync/:axis` (MASTER-DATA:52, có mã + bộ kiểm) · `/api/v1/catalog/feed/*` (NC-007:30).
2. **Vai liên kết:**
   - DOCUMENT có 8 vai, schema có 9 (`adjusts`);
   - NC-007 dùng thêm `supersedes`, `attachment` — không có trong enum.
3. **Tên bảng đầu phiếu:** `documents` (NC-007:39) vs `business_documents` (DOCUMENT:199, có mã).
4. **Đơn vị trên dây:** phong bì sự kiện có `tenantId:"1"` (EVENT:55) vs "`tenant_id` không bao giờ lên dây" (SPINE:31).
5. **"tenant" nghĩa là gì:** "pháp nhân thuộc sổ" (SPINE:125) vs Q-STD-1 "tenant = đơn vị / pháp nhân / sổ" vs NC-007 tenant = cửa hàng, `book` = tenant kế toán.
6. **Không có trục `org_unit`** trong spine; NC-007 dùng `org_unit_code`.

### 5.3 Con trỏ `updated_at|id` có thể bỏ sót dòng **[SL, có lập luận]**
- **Cơ chế lỗi:**
  - `updated_at` lấy giờ **bắt đầu** giao dịch (`now()` trong trigger BEFORE, 0182).
  - Giao dịch A bắt đầu lúc t1, commit lúc t3. Giao dịch B bắt đầu t2 > t1, commit t2'.
  - Người nhận kéo lúc t2' < t3, thấy B, con trỏ nhảy qua t2.
  - Khi A commit, dòng của A mang `updated_at = t1 < con trỏ` ⇒ **không bao giờ được trả**.
- **Lưới duy nhất hiện có:** digest chỉ bắt được nếu có người chạy đối soát.
- **Brief §5.2 ghi đúng điều này:** "không dùng `updated_at > last_sync` đơn độc".
- **Cách sửa đề xuất (Q-NC8-4, chi tiết ở ADR-P5 §3):**
  - nhật ký thay đổi ghi `xid` của giao dịch;
  - con trỏ mang **snapshot giao dịch** (`pg_current_snapshot()`) của lần đọc trước;
  - lần sau trả các dòng mà snapshot đó chưa thấy.
  - Chỉ so `seq` hay `xid < xmin` vẫn sót, vì `seq` được cấp lúc ghi, không phải lúc commit.

### 5.4 Khái niệm brief cần mà chưa có chuẩn
| Khái niệm | Hiện trạng |
|---|---|
| sổ ghi chủ dữ liệu có đời / chặn chủ cũ | không có; chủ là bảng tĩnh (SPINE:28-38) + `catalog_source` |
| snapshot + mốc nước cao | không có; chỉ `since=` rỗng + `meta.as_of` |
| con trỏ bền phía người nhận | không có (cột bản sao spine không có con trỏ) |
| sổ nhận xuyên app | mảnh rời: `event_consumptions` (kế toán), `action_requests`, ORD-6 / 18, LD-OPB-2 chưa làm |
| digest băm nội dung, digest vùng | không có; digest chỉ `{id, version}`; `version` = epoch ms |
| `workspace_id` / `instance_id` | chỉ nghiên cứu (NC-002:33-34, 162-169) |
| chứng từ quản / phản chiếu | có trong mã lõi, **không có trong chuẩn** |
| discovery | chỉ manifest; App Registry là đề xuất NC-002 |

---

## 6. Điểm chặn và nợ (tóm tắt cho kế hoạch)

| # | Điểm chặn / nợ | Ảnh hưởng |
|---|---|---|
| B1 | NT-HT-003 / NT-MH-011 / NT-BH-061 giữ tệp nền ở open-ketoan | kế toán chưa thể chuyển sang open-core ⇒ chưa thể dời `masterdata/*` về kế toán và rút `types.ts` |
| B2 | PHASE-004 của open-core chưa merge vào main | các việc W2 / W4 / W5 đang "trôi" trên nhánh; NC-008 phải gắn vào đó, không mở song song |
| B3 | con trỏ changefeed có thể sót dòng (§5.3) | mọi bản sao danh mục có thể lệch âm thầm |
| B4 | ID bigint trên dây ở feed kế toán (§2.4) | bản sao ở Cake / Kiot sẽ khoá theo id nội bộ của kế toán |
| B5 | Kiot là PHP | không dùng mã lõi ⇒ cần vector + bộ kiểm hộp đen + adapter |
| B6 | danh bạ instance chưa có (open-setup C7) | không có discovery; cấu hình tay theo tenant |
| B7 | test CSDL tự bỏ qua khi thiếu biến môi trường; GitHub Actions từng bị khoá | không có cổng chặn "skip ≠ pass" |
| B8 | combo không có bảng (ADR-0035), không có vị trí / bin, kênh bán ở module POS | 3 / 16 danh mục của brief không có chủ dữ liệu rõ |
