# NC-008 — Ba trụ cột dữ liệu xuyên app: Danh mục · Chứng từ · Đồng bộ

<!-- [2026-11-28 10:15 PM Johnny Chu - Chu Hoàng Anh] NC-008 — chủ (2026-11-28): engineering brief "OPEN CORE — Ba trụ cột nền tảng dữ liệu xuyên suốt" + hai sơ đồ (phân bổ master data giữa repo; khung open-core) ⇒ "research và làm tài liệu". Đợt W0: audit + gap + ADR đề xuất + kế hoạch; KHÔNG mã. -->

> **Loại:** nghiên cứu (W0 — audit & ADR) · **Trạng thái:** **đã chốt** — chủ duyệt phương án ① cho cả Q-NC8-1…10 (§5) ngày 2026-11-28; ADR-P1…P7 thành quyết định, triển khai theo 40-KE-HOACH (W1 trở đi)
<!-- [2026-11-28 11:44 PM Johnny Chu - Chu Hoàng Anh] NC-008 — chủ: "ok nhé, mở PR và tiến hành build open-core" ⇒ chốt ① cả bộ. --> · **Đứng trên:** canon R-CANON-16, 17, 18, 19 · NC-002 · NC-003 · NC-004 · NC-006 · **NC-007 (R-CHAIN-0)** · `bizcity_spine@1` 1.2 · `bizcity_master_data@1` 1.1 · `bizcity_item_master@1` · `bizcity_document@1` 1.5 · `bizcity_event@1` 1.3 · `bizcity_order_flow@1`
> **Không phải tuyên bố đã triển khai.** Mọi dòng "đang có" ở đây là **đọc mã** tại các SHA ở §2, không phải kết quả test mới.

## 1. Một câu

Ba trụ cột **đã có một nửa**, nhưng nằm rải rác và lệch nhau:
- **Chứng từ** đã có ở lõi (mức 4).
- **Đồng bộ** mới có outbox + webhook một chiều, và một changefeed duy nhất do open-ketoan tự viết.
- **Danh mục** chưa có cơ chế chung. Mỗi app ánh xạ sang kế toán theo một kiểu riêng (ba kiểu khác nhau).

Việc đúng không phải dựng ba khung mới. Việc đúng là **rút cái đang chạy lên lõi, thống nhất chuẩn, và lấp năm chỗ trống**:
1. bảng ánh xạ chung;
2. sổ nhận (inbox) + con trỏ người nhận;
3. snapshot có mốc an toàn;
4. digest theo băm nội dung;
5. ghi nhận chủ dữ liệu có "đời" (epoch) cho lúc chuyển từ app đứng riêng sang nối kế toán.

## 2. Bằng chứng đọc (origin/main, 2026-11-28)

| Repo | SHA | Ghi chú |
|---|---|---|
| open-core | `78095d6` | `@bizcity/platform` + `@bizcity/contracts` 0.5.0; PHASE-004 **chỉ ở nhánh** `docs/phase-004-core-doc-lap` (chưa merge) |
| open-ketoan | `9646cb8` | vẫn dùng `packages/platform` 0.1.0 + `@ketoan/contracts` của chính nó |
| open-cake | `832b218` | dùng open-core 0.5.0 (tgz) |
| open-kiot | `db0b7c2` | plugin WordPress / PHP, gần như chỉ có tài liệu |
| bizcity-platform | `fc424a3` | chuẩn + NC-001…007 |
| bizcity-open-setup | `8a981d2` | Frappe Site Manager cho site kế toán |

## 3. Tài liệu trong thư mục này

| Tệp | Nội dung | Brief §12 |
|---|---|---|
| [10-AUDIT.md](10-AUDIT.md) | hiện trạng từng repo theo ba trụ, có đường dẫn : dòng; tách **sự thật** và **suy luận**; nợ và điểm chặn | 1 |
| [20-GAP-MATRIX.md](20-GAP-MATRIX.md) | 16 danh mục × 3 app + năng lực từng trụ × repo: chủ, có gì, đích, rút / dời / adapter / bỏ, rủi ro, mã kiểm | 2 |
| [30-ADR-DE-XUAT.md](30-ADR-DE-XUAT.md) | 7 ADR đề xuất (ranh giới, danh mục & định danh, chủ dữ liệu & đời, chứng từ quản / phản chiếu, đồng bộ trên dây, ánh xạ chung, nâng cấp & phát hành) kèm phương án bị loại | 3 |
| [40-KE-HOACH-NGHIEM-THU.md](40-KE-HOACH-NGHIEM-THU.md) | bảy đợt W0–W6 **gắn vào phase đang có** (không mở PHASE mới), chuẩn cần sửa, ma trận nghiệm thu MD / DOC / SYNC / E2E / MIG / REL ↔ việc | 4, 5 |

## 4. Đọc hai sơ đồ của chủ theo luật đã chốt

**Sơ đồ 1 — phân bổ master data:**
- **open-core giữ cơ chế:** chuẩn `item_id`, chuẩn `contact_id` / `partner`, sinh định danh, phiên bản mã / tên, ánh xạ định danh, khung kiểm, changefeed, meta.
- **App giữ dữ liệu:**
  - Kế Toán giữ danh mục hàng, ĐVT, nhóm / biến thể / combo, tài khoản, thuế.
  - Cake giữ khách đa kênh.
  - HRM giữ nhân viên.
  - App nghiệp vụ tương ứng giữ giá vốn / lô / tồn.

Sơ đồ này **khớp** R-CHAIN-0 (NC-007 §0) và R-PLAT-3 (lõi chỉ nhận cái ≥ 2 app cần). Hệ quả: **lõi không tạo bảng hàng / ĐVT / đối tác**. Lõi chỉ tạo:
- bảng **cơ chế**: ánh xạ, con trỏ, sổ nhận, ghi nhận chủ;
- **khung khai báo**: `defineAxis` / `defineCatalog`, `registerSyncFeed`.

**Sơ đồ 2 — khung open-core:**
- open-core có tám khung: Workspace · Identity · **Master Data** · **Document** · Workflow · Event · Audit · Module SDK / UI.
- Mỗi app có Master Data + Documents + CSDL riêng.
- Dải "Workspace Data Continuity" (định danh · đồng bộ · quyền sở hữu · đối soát) chính là **trụ Đồng bộ** của brief.

Hiện có trong lõi:
- Identity, Workflow, Event, Audit: có;
- Document: có (mức 4);
- Workspace: chỉ ở mức `site` / `tenant`, chưa có `workspace_id`;
- Master Data: chưa có;
- Module SDK / UI: chưa có (W3 của PHASE-004).

**Điểm brief và luật đã chốt khác nhau — phải chủ quyết, không tự đổi:**
- **Brief:** chủ dữ liệu "cấu hình theo phạm vi, có chuyển giao epoch / fencing".
- **NC-007 R-CHAIN-0 + R-MD-1:** kế toán là chủ cố định, đồng bộ **một chiều**, app gửi **đề xuất**.

Đề xuất (ADR-P3) giữ R-CHAIN-0 làm mặc định. "Chuyển giao chủ" chỉ dùng cho **đúng một cạnh đã có**: app đứng riêng (`catalog_source = local`) → nối kế toán (`ketoan`). Đây chính là "đối chiếu một lần rồi thành bản sao" của NC-007, được viết lại thành giao thức có đời + chặn chủ cũ. Không mở authority tự do theo phạm vi.

## 5. Câu hỏi chờ chủ chốt

Phương án đề xuất là phương án ①, đi kèm câu "OK ① cả bộ" là đủ.

| Mã | Câu hỏi | ① Đề xuất | ② Khác |
|---|---|---|---|
| Q-NC8-1 | Chủ dữ liệu linh hoạt theo phạm vi (brief §3.4) hay giữ R-CHAIN-0? | **giữ R-CHAIN-0**; chuyển giao chỉ ở cạnh `local → ketoan`, có `authority_epoch` + chặn chủ cũ (ADR-P3) | chủ đổi được theo `(workspace, axis, scope)` — cần ADR cấp hệ + sửa NC-007 |
| Q-NC8-2 | Lõi có bảng danh mục (items, uom…) không? | **không**: lõi chỉ có bảng cơ chế; bảng danh mục ở app chủ; app bản sao dùng bảng bản sao theo khuôn spine §3 do lõi sinh qua `defineAxis` | lõi có bảng danh mục chung (Odoo `product.product`) — trái R-CHAIN-0 / R-PLAT-3 |
| Q-NC8-3 | Ba đường changefeed đang lệch (`/api/v1/<axis>` · `/api/v1/sync/:axis` · `/api/v1/catalog/feed/*`) | **một đường `GET /api/v1/sync/:axis`** (đã chạy ở kế toán, đã có bộ kiểm SC-SPINE-5); hai tên kia là bí danh rồi bỏ | đổi hết sang `/catalog/feed` theo NC-007 |
| Q-NC8-4 | Con trỏ `<updated_at>\|<id>` có thể **bỏ sót dòng** khi giao dịch ghi lâu commit sau (xem AUDIT §5.3) | **thêm nhật ký thay đổi `sync_changes`** (ghi `xid` của giao dịch) + **con trỏ mang snapshot giao dịch** của lần đọc trước (`pg_current_snapshot()`), lần sau trả các dòng snapshot đó chưa thấy; con trỏ cũ vẫn nhận trong thời gian chuyển | giữ `updated_at` + cửa sổ lùi cố định (ví dụ 5 s) — đơn giản, vẫn có xác suất sót |
| Q-NC8-5 | `version` trong ChangeRow = epoch ms của `updated_at` (MASTER-DATA:55) | **`version` = số nguyên tăng một ở chủ** + `content_hash`; giữ `updated_at` riêng | giữ epoch ms |
| Q-NC8-6 | Digest chỉ `{id, version, deleted}` | **thêm `hash`** (băm nội dung chuẩn hoá) + digest theo vùng (đếm + băm gộp) để khoanh lệch nhanh | giữ như cũ |
| Q-NC8-7 | ID trên dây của đối tác / chi nhánh: feed kế toán đang trả `id` bigint | **đối tác theo `code` (R-MD-2) + `uid`; chi nhánh theo `code` / `uid`**; bigint không lên dây | để bigint, ghi ngoại lệ |
| Q-NC8-8 | Ba kiểu ánh xạ (Cake `ext_*` + `contact_links`, Kiot `kiot_links`, OKT `tgs_catalog_*`) | **một bảng `entity_links` ở lõi** theo khuôn `kiot_links` (có hiệu lực, chỉ thêm); Cake dời dần | mỗi app giữ kiểu riêng, chỉ chuẩn hoá trên dây |
| Q-NC8-9 | Sổ nhận xuyên app | **`event_inbox` ở lõi** (khoá `(source_instance, event_id)` + băm thân; cùng ID khác băm ⇒ cách ly) — dùng cho sự kiện, đơn, lệnh kênh | mỗi app tự dedupe như hiện nay |
| Q-NC8-10 | `workspace_id` / `instance_id` lên dây khi nào? | **sau**: W4 dùng `site` + `tenant` (đủ cho một chuỗi); `bizcity_workspace@1` mở khi open-setup có danh bạ instance (C7) | đưa ngay vào phong bì sự kiện |

## 6. Kim chỉ nam

- **Danh mục:** hiểu đúng *cùng một thực thể*.
- **Chứng từ:** hiểu đúng *cùng một nghiệp vụ*.
- **Đồng bộ:** truyền, kiểm và đối soát những sự thật đó xuyên app.

Lõi là cơ chế, không phải chủ dữ liệu; lõi không thành ERP nguyên khối.
