# NC-006 — Đa chi nhánh, cấu hình danh mục chuẩn, tìm kiếm chứng từ, nguyên tắc sổ của các app
<!-- [2026-11-28 07:05 PM Johnny Chu - Chu Hoàng Anh] NC-006 — chủ (2026-11-28): "mockup-shots đẹp, ok. Lưu ý tính đa chi nhánh (dựa trên tenant-id là bé nhất), các cấu hình chuẩn master data, item master, tìm kiếm documents chuẩn hoá, nguyên tắc sổ cái của các ứng dụng là gì để bảo đảm tính xuyên suốt. Vẽ thêm phần user, role, cài đặt chung, các phần thuộc cấu hình, hệ thống, domain…" -->

> **Loại:** nghiên cứu + đề xuất · **Trạng thái:** Q-NC6-1…5 chủ chốt 2026-11-28 theo R-CHAIN-0 "kế toán quyết" — xem [NC-007 §1](NC-007-TRUC-CHUNG-TU-KE-TOAN-LA-NGUON.md#1-chốt-các-câu-hỏi-nc-006-theo-r-chain-0) (thay đề xuất §1, §2 về `branch_code` và `catalog_source = chain`) · **Đứng trên:** canon R-CANON-1, 13, 16, 18 · §4 Năm nguyên tắc sổ · spine 1.2 · NC-004 · NC-005
> **Mockup kèm:** [open-core `docs/ui/mockup-shots/f7…f13`](https://github.com/hoanganh8389/open-core/tree/main/docs/ui/mockup-shots) (người dùng, vai & quyền, cài đặt chung, cấu hình danh mục, hệ thống, tên miền & Workspace, tìm kiếm chứng từ)

## 1. Đa chi nhánh — `tenant_id` là đơn vị nhỏ nhất

```text
Workspace (doanh nghiệp / chuỗi)          — chỉ ghi trạng thái; gốc ở WP bizcity hub (Q-PIL-5)
 └ site (một CSDL mỗi app: kt_<slug>, pos_<slug>, cake_<slug>)
    └ tenant = CỬA HÀNG / CHI NHÁNH = blog_id   ← ĐƠN VỊ NHỎ NHẤT: cô lập dữ liệu (RLS), đánh số chứng từ, sổ của app, quyền
       └ chiều dữ liệu trong tenant: kho · quầy · phòng ban · ca  (không cô lập — chỉ lọc / phân quyền phạm vi)
```

| Luật | Nội dung |
|---|---|
| R-MB-1 | **Ghi luôn trong đúng một tenant.** Mọi chứng từ, dòng sổ, tệp, việc mang `tenant_id`; không có bản ghi "của cả chuỗi" ở bảng nghiệp vụ |
| R-MB-2 | **Đọc gộp chuỗi chỉ đọc**: vai cấp chuỗi (chủ chuỗi, kế toán chuỗi) được gán nhiều tenant (`user_role_assignments` phạm vi tenant); báo cáo gộp = truy vấn nhiều tenant cùng site, **không** sao chép dữ liệu |
| R-MB-3 | **Chọn tenant ở thanh trên** (R-UX-2); tenant đang chọn là ngữ cảnh của mọi thao tác ghi; chế độ "Tất cả cửa hàng" chỉ có ở màn đọc / báo cáo |
| R-MB-4 | **Cài đặt chung cả chuỗi** đặt ở bậc `site` của thang phạm vi (Q-PIL-6); cửa hàng ghi đè ở bậc `tenant` |
| R-MB-5 | **Chuyển giữa cửa hàng** (chuyển kho, điều chuyển) = hai chứng từ ở hai tenant nối bằng `document_links` (`source`), không một chứng từ hai tenant |

**Nối với kế toán (Q-NC6-1).** Sổ kế toán theo **pháp nhân**: chuỗi một mã số thuế = **một** sổ, cửa hàng là **chi nhánh** trong sổ đó. Đề xuất: mỗi tenant vận hành (POS, cake, kho) khai **`ledger_ref = { book: <tenant kế toán>, branch_code }`** (tenants.settings, bậc tenant); chứng từ gửi sang kế toán mang `branch_code` của cửa hàng; open-ketoan giữ `branches` là cây chi nhánh **trong pháp nhân** (khớp spine §2 `branch_code`). Chuỗi nhiều pháp nhân = nhiều tenant kế toán.

## 2. Cấu hình chuẩn danh mục (master data) và mặt hàng (item master)

### 2.1 Bảng chủ danh mục

| Danh mục | Định danh trên dây | Chủ | Ai giữ bản sao | Cấu hình chuẩn (khoá `bizcity.masterdata.*`) |
|---|---|---|---|---|
| Mặt hàng | `item_id` ULID + mã có phiên bản | theo `catalog_source`: `local` (app) · `chain` (tenant chủ danh mục của chuỗi) · `ketoan` | mọi app bán / kho | xem §2.2 |
| Đơn vị tính | tên ĐVT của chủ, tỷ lệ về đơn vị nhỏ nhất | cùng mặt hàng | cùng mặt hàng | danh sách 40 ĐVT chuẩn (H-9), ≤ 10 ĐVT / mặt hàng |
| Nhóm hàng | mã nhóm, cây | cùng mặt hàng | | độ sâu cây, nhóm bắt buộc |
| Bảng giá | mã bảng giá | app bán (theo tenant) hoặc chuỗi | | giá gồm thuế (H-14), làm tròn |
| Thuế suất | `KCT · 0 · 5 · 8 · 10 · KKKN` | kế toán | mọi app | ánh xạ mã cũ `R00…` |
| Đối tượng / khách | `partner.code` ↔ `contact_id` | kế toán / open-cake | mọi app | quy tắc mã (SĐT đã xác minh → `CAKE-…` → `KHACH-LE`) |
| Chi nhánh / kho | `branch_code`, `warehouse_code` | kế toán (trong pháp nhân) | POS, kho | kho mặc định của cửa hàng |
| Phương thức thanh toán, ngân hàng | mã | kế toán | POS, cake | |

| Luật | Nội dung |
|---|---|
| R-MD-C1 | Mỗi danh mục **một chủ** theo `catalog_source`; ghi chỉ qua chủ, bản sao kéo bằng changefeed (`/api/v1/sync/<trục>`) — không hai nơi cùng sửa (R-CANON-16) |
| R-MD-C2 | **`catalog_source = chain`** (Q-NC6-2): một tenant được chỉ định làm **chủ danh mục của chuỗi**; tenant khác giữ bản sao + ghi đè cục bộ được phép (giá bán, đang bán / ngừng) |
| R-MD-C3 | Mã có phiên bản theo ngày, ID bất biến; gộp = `merged_into`, không xoá (P5) |
| R-MD-C4 | Mọi danh mục có `ListDef` (lọc / xuất) + **nhập có chạy thử** + changefeed + `digest` đối chiếu |

### 2.2 Cấu hình mặt hàng (một bộ cho mọi app)

| Nhóm | Khoá / trường | Chuẩn |
|---|---|---|
| Định danh | `item_id`, mã SKU `[0-9A-Z]{1,64}`, mã vạch (nhiều), mã ngoài `external:<nguồn>` | R-ITEM-0, H-1…5 |
| Loại | `goods · material · finished · service · tool · asset · gift · packaging · other` | ITEM-MASTER |
| Biến thể | **một cơ chế**: mặt hàng cha + thuộc tính biến thể (màu, cỡ…) ⇒ mỗi biến thể là một `item_id` (Q-NC6-3) | thay hai cơ chế song song |
| ĐVT | đơn vị nhỏ nhất (tỷ lệ 1 = đơn vị kho) + ĐVT bán / mua với tỷ lệ; số lượng lưu theo đơn vị nhỏ nhất | spine 1.2 Q-PIL-1 |
| Thuế, giá | thuế suất mặc định; giá gồm thuế, 2 chữ số lẻ | H-11…14 |
| Theo dõi | lô · hạn dùng · số seri (cờ bật theo mặt hàng); vị trí kho (lớp mềm tới khi app thứ hai cần — Q-SPINE-2) | |
| Kế toán | phương pháp giá vốn, tài khoản mặc định — **chỉ** ở open-ketoan (app khác không thấy) | R-ITEM-10 |
| Thuộc tính mở | `entity_meta` theo registry (không tiền / số lượng / thuế — R-DATA) | lớp mềm |

## 3. Tìm kiếm chứng từ chuẩn hoá

| Mã | Nội dung |
|---|---|
| R-DS-1 | **Một danh sách lõi `core.document.list`** trên `business_documents` (đã ở `0001`) theo `bizcity_list@1`: `q` (số chứng từ, đối tượng, ghi chú — bỏ dấu), `f.doc_type.in`, `f.status_group.in` (sáu nhóm), `f.doc_date.between`, `f.partner.eq`, `f.branch.in`, `f.amount.gte/lte`, `sort`, con trỏ, xuất |
| R-DS-2 | Mọi loại chứng từ của mọi module **tự có mặt** ở đây khi `registerDocumentType` — không màn tìm chứng từ riêng cho từng loại |
| R-DS-3 | `⌘K`: gõ số chứng từ / `doc_ref` ⇒ mở thẳng; gõ chữ ⇒ gợi ý từ `core.document.list` + danh sách có `search: true` |
| R-DS-4 | Quyền: thấy loại chứng từ có quyền xem (`registerDocumentPermission`) × phạm vi vai (tenant / kho); RLS luôn bật |
| R-DS-5 | Xuyên app: `doc_ref` của app khác ⇒ `core.trace.lookup` gợi ý app kế (PHASE-002 S002-5) — một ô tìm cho cả chuỗi chứng từ |
| R-DS-6 | Chỉ mục: `unaccent` + `pg_trgm` trên `doc_no`, tên đối tượng, ghi chú; `(tenant_id, doc_date desc, id)` cho con trỏ |

## 4. Nguyên tắc sổ của các app

Năm nguyên tắc sổ của canon (§4) áp **mọi app có sổ**; mỗi app **một sổ, một trục** (R-CANON-1):

| App | Sổ (chỉ thêm) | Trục | Cửa nạp (P3) | Nhận từ app khác |
|---|---|---|---|---|
| open-ketoan | bút toán (Nợ = Có) | `doc_key` + version → entry | `postDocumentIn` | chứng từ bán / mua / kho / lương có `doc_ref@version`, `branch_code` |
| Kho (trong open-ketoan, `bizcity_inventory@1`) | dòng vận động lô | lô × kho | cửa nạp kho | xuất / nhập từ POS, MRP |
| POS / Kiot | giao dịch ba chân | `txn_id` | `Kernel::submit` | đơn yêu cầu từ cake |
| open-cake | sổ chạm khách | `contact_id` | `submitTouchIn` | tin từ Cell |
| HRM (sau) | công / lương | `employee` (nợ Q-PIL-7) | cửa nạp HRM | — ; gửi bảng lương sang kế toán |
| MRP (sau) | lệnh sản xuất / tiêu hao | lệnh SX | cửa nạp MRP | gửi xuất / nhập kho |

| Mã | Luật xuyên app |
|---|---|
| R-LG-1 | **Chỉ app chủ ghi sổ của nó**; app khác gửi chứng từ vào **cửa nạp** của chủ với `doc_ref@version` (P3) — POS không ghi bút toán (P4), cake không ghi giao dịch |
| R-LG-2 | **Một chứng từ, một phiên bản, một lần**: cùng `(doc_ref, version)` ⇒ `unchanged`; version cũ ⇒ 409; version mới ⇒ đảo dòng cũ rồi ghi (P3) |
| R-LG-3 | **Sửa = dòng đảo** (P2) — trigger chặn UPDATE / DELETE / TRUNCATE ở mọi bảng sổ; khoá kỳ chặn ghi vào kỳ đã khoá |
| R-LG-4 | Mỗi dòng sổ mang `tenant_id` + `branch_code` + `doc_ref@version` nguồn ⇒ truy ngược được tới chứng từ gốc ở app khác |
| R-LG-5 | **Bộ khung sổ ở lõi** (Q-NC6-4): open-core cấp `defineLedger` (bảng chỉ thêm + trigger chặn sửa + chuỗi băm tuỳ chọn + khoá kỳ) và `defineIntake` (cửa nạp `(source, doc_key, version)` + idempotent + đảo khi version mới) — mỗi app khai sổ của mình, không tự viết lại năm nguyên tắc |

## 5. Câu hỏi (đã chốt — NC-007 §1)

| Mã | Câu hỏi | Đề xuất |
|---|---|---|
| Q-NC6-1 | Cửa hàng (tenant vận hành) nối sổ kế toán (pháp nhân) thế nào | `ledger_ref = { book, branch_code }` ở mỗi tenant vận hành (§1) |
| Q-NC6-2 | Danh mục dùng chung cả chuỗi | thêm `catalog_source = chain` (tenant chủ danh mục) cạnh `local` / `ketoan` |
| Q-NC6-3 | Biến thể | một cơ chế: cha + thuộc tính, mỗi biến thể một `item_id` |
| Q-NC6-4 | Bộ khung sổ ở lõi | có — `defineLedger` + `defineIntake` (rút từ open-ketoan / open-cake / POS) |
| Q-NC6-5 | Báo cáo gộp chuỗi | đọc nhiều tenant cùng site theo vai cấp chuỗi; không kho dữ liệu riêng giai đoạn này |

## Nhật ký

- 2026-11-28: mở NC-006; kèm mockup f7…f13.
- 2026-11-28: chủ chốt Q-NC6-1…5 theo nguyên tắc "kế toán quyết" (NC-007 §1): `ledger_ref {book, org_unit_code}` — nút bất kỳ trong cây tổ chức nhiều tầng; bỏ `catalog_source = chain`.
