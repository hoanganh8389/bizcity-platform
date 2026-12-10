# Chuẩn dữ liệu — trục cứng, lớp mềm kiểu WordPress

<!-- [2026-11-24 03:04 PM Johnny Chu - Chu Hoàng Anh] CANON-DATA — chủ (2026-11-24): "DB chuẩn hoá tối ưu giống wp, với cpt hoặc các option, usermeta, postmeta để giải quyết dữ liệu ít, phân mảnh, không chuẩn hoá, để không gian cho trục dọc contact id, document, item id masterdata". Gốc: open-ketoan bizcity_settings@1 (setting_values chỉ thêm, phạm vi install…record), bizcity_data@1, R-DB-12 (không JSON cài đặt chưa đăng ký). -->

> <!-- [2026-12-05 03:14 PM Johnny Chu - Chu Hoàng Anh] CANON-HOME-2 — dời từ open-hub về bizcity-platform docs/canon (chủ chốt 2026-12-05); nội dung không đổi -->
> **Phiên bản:** 1.0.0-draft · 2026-11-24 · **Thuộc:** bộ canon Bizcity — bizcity-platform `docs/canon/` (R-CANON-15)

## 1. Ý tưởng

WordPress sống được 20 năm với vài bảng nhờ `posts` + `postmeta` + `options` + `usermeta`: thứ gì cũng nhét được, không cần migration. Giá phải trả: truy vấn khó, không ràng buộc, báo cáo chậm, dữ liệu rác. Bizcity lấy **cái lợi** (không phải tạo bảng cho mọi thứ vụn vặt) và chặn **cái hại** (registry + ngưỡng thăng cấp), đồng thời **giữ trục dọc chuẩn hoá chặt**.

```text
┌──────────────────────────── TRỤC CỨNG (chuẩn hoá, cột thật, chỉ-thêm) ────────────────────────────┐
│ contacts · contact_identities · touch_ledger    business_documents · document_links               │
│ partners · items · item_codes                   accounting_events · ledger_lines · audit_logs     │
└────────────────────────────────────────────────▲───────────────────────────────────────────────────┘
                                                 │ gắn vào bằng (entity_type, entity_id)
┌──────────────────────────── LỚP MỀM (có registry, JSONB, phạm vi) ────────────────────────────────┐
│ options (≈ wp_options)   user_meta (≈ wp_usermeta)   entity_meta (≈ wp_postmeta)                   │
│ record_types + records (≈ custom post type)                                                       │
└────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

## 2. Bốn bảng lớp mềm (có ở mọi app; bản đầu ở open-cake `@bizcity/flex`, thăng vào `@bizcity/platform` khi app thứ hai dùng — D-PLAT-4)

<!-- [2026-11-24 03:10 PM Johnny Chu - Chu Hoàng Anh] PLATFORM-SPLIT — chủ chốt: open-cake làm bản đầu lớp mềm. -->

| Bảng | ≈ WordPress | Cột | Dùng cho |
|---|---|---|---|
| `setting_values` (**options**) | `wp_options` | đã có ở open-ketoan: `(tenant_id, key, scope_type, scope_id, value jsonb, valid_from, version)` chỉ thêm | cấu hình đơn vị / chi nhánh / người dùng / bản ghi, có hiệu lực theo ngày (`bizcity_settings@1`) |
| `user_meta` | `wp_usermeta` | `(tenant_id, user_id, key, value jsonb, updated_at, updated_by)` · PK `(tenant_id, user_id, key)` | tuỳ chọn cá nhân: cột đang ẩn, bộ lọc lưu, chữ ký trả lời, phím tắt. **Không** quyền, không vai (đó là trục authz) |
| `entity_meta` | `wp_postmeta` | `(tenant_id, entity_type, entity_id, key, value jsonb, updated_at, updated_by)` · PK `(tenant_id, entity_type, entity_id, key)` | vài trường thêm gắn vào thực thể trục: `contact` (sở thích, size áo, nguồn biết đến), `document` (ghi chú in), `item` (màu, chất liệu hiển thị) |
| `record_types` + `records` | custom post type + `wp_posts` | `record_types (key, app, label, schema jsonb, version, permissions, list_columns, status)`; `records (id bigint, record_id ulid, tenant_id, type, title, status, parent_id, owner_user_id, contact_id NULL, doc_ref NULL, data jsonb, created_*, updated_*, archived_at)` | loại bản ghi nhỏ không đáng một bảng: mẫu tin nhắn nhanh, kịch bản trả lời, mẫu in, danh sách FAQ, phiếu khảo sát, câu hỏi sàng lọc khách, mẫu email |

Mỗi bảng có `tenant_id` + RLS FORCE; `entity_meta` và `records` có lịch sử qua `audit_logs` (before / after).

## 3. Registry — lớp mềm nhưng không tự do

**R-DATA-1.** Không khoá nào được ghi nếu chưa có trong registry (kế thừa R-DB-12 "không JSON cài đặt chưa đăng ký"):

| Registry | File | Khai |
|---|---|---|
| options | `bizcity-settings.registry.json` (đã có ở open-ketoan) | `key bizcity.<miền>.<khoá>`, `scopes`, `type`, `default`, `permission`, `audit` |
| user_meta | `bizcity-user-meta.registry.json` | `key`, `type` (zod), `default`, `pii` |
| entity_meta | `bizcity-entity-meta.registry.json` | `entity_type`, `key`, `type`, `indexed` (bool), `pii`, `owner_app`, `promote_when` |
| record_types | `modules/<key>/record-types/*.json` hoặc `packages/*/record-types/` | `key <app>.<loại>`, `schema` (JSON Schema từ zod), `version`, quyền `xem/lap/sua/xoa`, cột danh sách, `links: {contact?, document?}` |

Ghi qua API chung: `getMeta / setMeta`, `records.create/update/archive` — mỗi cái là **một action** (R-CANON-14), kiểm `type` bằng zod sinh từ registry.

## 4. Đặt dữ liệu ở đâu — cây quyết định

```text
Có phải sự thật của một trục? (người, chứng từ, hàng, đối tượng công nợ, bút toán, lần chạm khách)
 ├─ có ──► BẢNG TRỤC (cột thật, khoá ngoại, chỉ-thêm nếu là sổ). Không bao giờ ở lớp mềm.
 └─ không
     ├─ có tiền / số lượng / dùng để tính sổ? ──► bảng thật của module (numeric(18,2)/(18,4)) — không JSON
     ├─ là cấu hình theo phạm vi (đơn vị / chi nhánh / người / thời gian hiệu lực)? ──► options
     ├─ là tuỳ chọn của một người dùng? ──► user_meta
     ├─ là vài trường phụ gắn vào một thực thể trục? ──► entity_meta
     ├─ là một loại bản ghi nhỏ, ít, tự đứng (có tiêu đề, trạng thái)? ──► record_type + records
     └─ còn lại / lớn / truy vấn nặng ──► module với bảng riêng mod_<key>.*
```

## 5. Luật lớp mềm

| Mã | Luật |
|---|---|
| **R-DATA-1** | Khoá / loại phải có trong registry; ghi khoá lạ ⇒ `VALIDATION_ERROR` reason `META_KEY_UNKNOWN` |
| **R-DATA-2** | **Không** đặt trong lớp mềm: ID trục của chính nó, tiền, số lượng, thuế suất, trạng thái chứng từ, quyền / vai, danh tính kênh, bí mật |
| **R-DATA-3** | Tham chiếu tới trục luôn bằng **ID** (`contact_id`, `doc_ref`, `item_id`), không bằng tên / mã hiển thị |
| **R-DATA-4** | Báo cáo **không** cộng số từ lớp mềm; chỉ dùng để lọc / hiển thị |
| **R-DATA-5** | Khoá cần lọc thường xuyên khai `indexed: true` ⇒ migration tạo chỉ mục biểu thức `((value->>'…'))` có điều kiện `key = '…'`; không quá 5 khoá chỉ mục / loại thực thể |
| **R-DATA-6** | `pii: true` ⇒ che trong log, sự kiện, bằng chứng (`sha256:`), xuất cần quyền xuất |
| **R-DATA-7** | Đổi `schema` của `record_type` = bump `version`; bản ghi cũ đọc bằng bộ chuyển đổi khai trong registry, không sửa hàng loạt im lặng |
| **R-DATA-8** | Xoá = `archived_at` (records) hoặc ghi giá trị rỗng có bằng chứng (meta); không `DELETE` vật lý khi đã được tham chiếu (ECP-13) |

## 6. Thăng cấp — khi lớp mềm phải thành bảng thật

**R-DATA-9.** Một khoá meta hoặc một `record_type` **phải** thăng cấp thành bảng / cột thật (migration + chuyển dữ liệu + giữ đọc cũ một bản phát hành) khi **một** điều sau đúng:

| Dấu hiệu | Ngưỡng |
|---|---|
| được JOIN trong báo cáo / màn danh sách chính | ≥ 1 truy vấn thường trực |
| số dòng một đơn vị | `records` > 50 000 dòng / loại, hoặc `entity_meta` > 200 000 dòng / khoá |
| cần ràng buộc | khoá ngoại, `UNIQUE`, kiểm số |
| tham gia tính tiền / sổ / tồn | bất kỳ |
| ≥ 2 app đọc | bất kỳ ⇒ có chủ + hợp đồng |
| p95 truy vấn theo khoá đó | > 200 ms |

Chẩn đoán L2 đo các ngưỡng này và phát finding `DATA-PROMOTE-*` (R-DIAG).

## 7. Ví dụ ở open-cake

| Nhu cầu | Đặt | Vì |
|---|---|---|
| khách, số điện thoại, PSID | `contacts`, `contact_identities` | trục |
| "size áo hay mặc", "nguồn biết shop" | `entity_meta (contact, cake.size_ao)` | trường phụ, ít, hay đổi |
| tin nhắn nhanh, mẫu trả lời | `record_type cake.quick_reply` | loại nhỏ tự đứng, có màn CRUD tự sinh |
| trần gửi / giờ, giờ được gửi | `options bizcity.cake.send_cap_per_hour` (phạm vi tenant / tài khoản kênh) | cấu hình có hiệu lực |
| cột đang ẩn ở danh bạ, bộ lọc lưu | `user_meta cake.contacts.columns` | tuỳ chọn cá nhân |
| nhãn khách, giai đoạn | `touch_ledger` (kind `tag` / `stage`) + `contact_state` | là lần chạm khách, cần lịch sử và báo cáo |
| chiến dịch gửi hàng loạt | module `mod_broadcast` | nghiệp vụ riêng, nhiều dòng, có trạng thái chạy |

## 8. Kiểm

| Mã | Kiểm |
|---|---|
| SC-DATA-1 | mọi `key` trong `entity_meta` / `user_meta` / `setting_values` có trong registry |
| SC-DATA-2 | không khoá meta nào tên khớp danh sách cấm (`price`, `amount`, `qty`, `tax`, `status`, `role`, `token`, `cookie`, `password`) |
| SC-DATA-3 | không truy vấn báo cáo nào `SUM` trên `value` JSONB |
| SC-DATA-4 | finding `DATA-PROMOTE-*` mở > 30 ngày ⇒ cảnh báo review |
