# NC-007 — Kế toán là nguồn của chuỗi · trục chứng từ chung · danh sách không xoá · nhật ký & lỗi · media
<!-- [2026-11-28 07:34 PM Johnny Chu - Chu Hoàng Anh] NC-007 — chủ (2026-11-28): "danh mục nhóm hàng từ open-ketoan thì mặt hàng, mã hàng sẽ được chuẩn hoá dễ hơn, sync về source of truth từ cài đặt của kế toán cũng là chuẩn nhất. Quản lý danh mục riêng. Quản lý mặt hàng riêng… Hệ thống nhật ký, sổ cái của document (học từ post, post meta, tính yaml, versioning) cần chuẩn hoá để làm trục cốt lõi xuyên suốt… chuẩn hoá cả bộ lọc, thanh công cụ list, nguyên tắc không xoá, chỉ huỷ nháp, đưa vào archived, restore lại được. Nhật ký, mã trace… ghi chép lỗi, mã lỗi, tình trạng sửa lỗi, fix, lý do. Chưa có mockup quản lý media, R2 S3… Q-NC6-1: cửa hàng nối sổ kế toán và định danh bằng tenant id; đa cấp thì chi nhánh có thể là một lớp ở giữa… Nguyên tắc quản lý chuỗi, source of truth về open-ketoan quyết định." -->

> **Loại:** nghiên cứu + quyết định · **Trạng thái:** chủ đã chốt nguyên tắc gốc (§0), duyệt mockup f14…f20 và chốt đa tiền tệ (§8) — 2026-11-28 · **Đứng trên:** canon R-CANON-16, 18, 19 · NC-004 · NC-005 · NC-006 · `bizcity_document@1` · `bizcity_errors@1` · `bizcity_observability@1` · `bizcity_list@1`
> **Mockup kèm:** open-core `docs/ui/mockup-shots/f14…f20` — nhóm hàng (nguồn kế toán), mặt hàng + thanh công cụ chuẩn, "Tất cả bộ lọc" + cây đơn vị, lưu trữ & thùng rác, nhật ký & trace, lỗi & sửa lỗi, media (R2 / S3). f10, f12 sửa theo §1.

## 0. Nguyên tắc gốc — kế toán quyết (R-CHAIN-0)

**Chuỗi do open-ketoan quản.** Mọi thứ thuộc "cấu trúc doanh nghiệp" — pháp nhân, cây đơn vị (miền, chi nhánh, kho tổng, cửa hàng), danh mục hàng (ngành → nhãn → nhóm, mã hàng, ĐVT), đối tượng, thuế suất — có **một chủ là open-ketoan**. App vận hành (open-cake, open-kiot / POS, open-hrm…) **đọc** về, **không** tự đặt cấu trúc song song. App chạy một mình (chưa nối kế toán) vẫn dùng `catalog_source = local` theo khuôn của kế toán (R-CANON-16); nối vào thì kế toán thắng, bản local chuyển thành bản sao chỉ đọc sau một lần đối chiếu.

## 1. Chốt các câu hỏi NC-006 theo R-CHAIN-0

| Mã | Chốt |
|---|---|
| Q-NC6-1 | Cửa hàng định danh bằng **`tenant_id`** (đơn vị cô lập dữ liệu nhỏ nhất của app). Mỗi tenant vận hành khai **`ledger_ref = { book, org_unit_code }`**: `book` = tenant kế toán (pháp nhân / sổ), `org_unit_code` = **một nút bất kỳ** trong cây tổ chức của kế toán (`org_units`, nhiều tầng: Công ty → Miền → Chi nhánh / kho tổng → Tỉnh → điểm kinh doanh). Tầng giữa (miền, chi nhánh, kho tổng) **không phải cửa hàng** và chỉ có ở kế toán; app đọc cây qua `GET /api/v1/org-units/tree` (chỉ đọc), lọc / phân quyền theo nhánh cây. Thay đề xuất `{book, branch_code}` của NC-006. |
| Q-NC6-2 | **Bỏ `catalog_source = chain`.** Chuỗi có kế toán ⇒ `catalog_source = ketoan` cho mọi tenant của chuỗi; danh mục nhóm (Ngành → Nhãn → Nhóm, `item_classes` + `sku_code`) và mã hàng sinh theo luật SKU của kế toán (`ngành 2 + nhãn 3 + nhóm 1 + số thứ tự 3`, ví dụ `110063101`). App tạo mặt hàng = gửi **đề xuất** sang kế toán (một cửa ghi), kế toán cấp mã, đồng bộ về; trong lúc chờ mặt hàng ở trạng thái "Chờ kế toán cấp mã" (f15). Ghi đè cục bộ được phép: giá bán theo bảng giá cửa hàng, đang bán / ngừng bán. |
| Q-NC6-3 | Biến thể theo item master của kế toán: mỗi biến thể **một `item_id` + một mã hàng** theo luật SKU; app chỉ hiển thị nhóm biến thể, không tự sinh mã. |
| Q-NC6-4 | Có: `defineLedger` + `defineIntake` ở open-core, **rút từ mã open-ketoan** (bản chạy thật), không viết mới. |
| Q-NC6-5 | Báo cáo gộp chuỗi **ở kế toán** (lọc theo cây đơn vị — f16); app vận hành chỉ báo cáo theo tenant của mình, muốn gộp thì gọi API báo cáo của kế toán. |

## 2. Danh mục riêng, mặt hàng riêng

Hai màn tách nhau ở mọi app (theo DM11 của kế toán):

| Màn | Ở open-ketoan | Ở app vận hành |
|---|---|---|
| **Nhóm hàng** (f14) — ba cột Ngành → Nhãn → Nhóm, mã SKU từng cấp, đếm mặt hàng | thêm / sửa / ngừng dùng / thùng rác | chỉ đọc + "Đề xuất nhóm mới" (gửi duyệt) + banner nguồn & lần đồng bộ |
| **Mặt hàng** (f15) — danh sách chuẩn `bizcity_list@1` | đủ thao tác, cấp mã | thêm = đề xuất; sửa trường cục bộ (giá, đang bán); xem nguồn |

Luật: **R-CAT-1** nhóm và mã hàng chỉ sinh ở kế toán · **R-CAT-2** ngừng dùng thay xoá; mã đã cấp không tái dùng · **R-CAT-3** đồng bộ một chiều kế toán → app qua changefeed (`/api/v1/catalog/feed/*`), có lần đối chiếu và nút "Kiểm khớp" · **R-CAT-4** đề xuất từ app là chứng từ (`catalog.proposal:<id>`) có trạng thái, duyệt / trả lại ở kế toán.

## 3. Trục chứng từ chung — học `wp_posts` / `wp_postmeta` / revisions

Mục tiêu: một trục duy nhất cho mọi app (open-hrm, open-kiot, open-cake, …) — app chỉ khai **loại** chứng từ và bảng dòng của mình.

| WordPress | open-core (đề xuất) | Ghi chú |
|---|---|---|
| `register_post_type` | `defineDocumentType({ type, prefix, workflow: <YAML>, lines, meta })` | loại = `<module>.<loại>` (khớp `doc_ref`) |
| `wp_posts` | `documents` — đầu phiếu chung: `doc_ref`, `type`, `number`, `status`, `version`, `tenant_id`, `org_unit_code`, `party_code`, `doc_date`, `total`, `author`, `created_at / updated_at`, `archived_at` | đã có ở core 0001 (bizcity_document@1 §4) — chuẩn hoá cột, không thêm bảng thứ hai |
| `post_status` + transition hooks | workflow YAML (`bizcity_document_workflow@1`) + hook `document.transition` | sáu nhóm trạng thái STD-DOC-4 |
| `wp_postmeta` | `document_meta` (khoá đăng ký trong registry, kiểu, lớp A/B/C) | thứ không đáng thành cột; lên cột theo ngưỡng promote (NC-002) |
| revisions | `document_versions` — ảnh chụp bất biến mỗi lần sửa sau duyệt (`@1`, `@2`…) | đã duyệt thì sửa = phiên bản mới, không ghi đè |
| `post_parent` / relations | `document_links` (DocLink chín vai) | nguồn → đích xuyên app |
| comments | `document_activities` (chatter: ghi chú, việc, nhật ký đổi trạng thái) | NC-005 |
| attachments | `media` + link vai `attachment` (§6) | |
| trash | `archived_at` + thùng rác (§4) | |

Luật trục: **R-DOCX-1** mọi chứng từ của mọi app nằm trong `documents` (bảng dòng riêng của app khoá theo `doc_ref`) · **R-DOCX-2** số chứng từ đánh một chỗ (`ctx.documents.number`) · **R-DOCX-3** sửa sau duyệt = phiên bản mới + DocLink `supersedes` · **R-DOCX-4** mọi lần đổi trạng thái ghi `document_activities` (ai, lúc, từ → tới, lý do) và sự kiện outbox · **R-DOCX-5** sổ (ledger) chỉ nhận chứng từ đã duyệt qua `defineIntake(source, doc_key, version)`; phiên bản mới ⇒ đảo bản cũ rồi ghi bản mới · **R-DOCX-6** tìm chứng từ toàn hệ qua `core.document.list` (f13) đọc chính trục này.

## 4. Danh sách: thanh công cụ, bộ lọc, không xoá

**Thanh công cụ (R-TB-1…5)** — thứ tự cố định ở mọi danh sách (f15): `Thêm · Nhân bản` | `Nạp · Xuất ▾ · In ▾ · Nhập Excel` | `Lưu trữ · Thùng rác (n) · ⋯` — bên phải `Cột`. Nút không có quyền thì **ẩn**; có quyền nhưng chưa chọn dòng thì **mờ**. Chọn dòng hiện thanh thao tác hàng loạt (mỗi dòng một action). **Không có "Xoá hết".**

**Bộ lọc (R-FL-1…5)** — chip nhanh trên danh sách + ngăn **"Tất cả bộ lọc"** (f16): bộ tham số đã lưu (`user_meta`), Kỳ (đầu tháng đến nay, tháng trước, quý…), từ / đến ngày, **chọn đơn vị theo cây kế toán** (tab Cây · Danh sách · Kho; Đang dùng; Chọn tất / Bỏ chọn / Mở hết / Thu gọn; dòng tóm tắt "đang chọn …, chưa gắn …"), ghim bên trái, `Tìm kiếm` + `In`. Bộ lọc nằm trên URL theo `bizcity_list@1`; phạm vi vai luôn giao với lựa chọn.

**Không xoá (R-DEL-1…6)** (f17):

| Loại | Vòng đời |
|---|---|
| Chứng từ nháp | **Huỷ nháp** → `cancelled` (giữ, lọc ẩn) |
| Chứng từ chờ duyệt | Trả lại → nháp |
| Chứng từ đã ghi sổ | **Đảo** (chứng từ đảo) hoặc **phiên bản mới**; không huỷ, không xoá |
| Danh mục / mặt hàng / khách | **Lưu trữ** (`archived_at`) → **Khôi phục**; Lưu trữ → Thùng rác → **Xoá vĩnh viễn chỉ khi chưa từng dùng ở chứng từ**, quyền riêng, ghi bằng chứng (giống `catalog_trash` 0146 của kế toán) |

Mỗi bước ghi hoạt động (ai, lúc, lý do). Lõi cấp sẵn hành động `archive` / `restore` / `purge` cho mọi `defineListAction`.

## 5. Nhật ký, trace, mã lỗi, sửa lỗi

Rút từ open-ketoan (DEV03 nhật ký, HT20 lỗi hệ thống, `docs/ops/TU-DONG-SUA-LOI.md`) thành chuẩn chung `bizcity_issues@1` (đề xuất):

- **Nhật ký & trace (f18):** cột cố định `Lúc · Mức · Sự việc / route · Mã lỗi · ms · Ai · Trace · Mã tra cứu`; luôn khoanh theo đơn vị đang chọn; nguồn Loki + Tempo + CSDL hiện trạng thái; bấm trace mở thác span (http → authz → db → lỗi) cùng câu báo người dùng thấy. Tên span / thuộc tính theo `bizcity_observability@1`.
- **Mục lỗi (f19):** `fp` = băm(phân hệ + mã lỗi + sự việc + câu báo đã chuẩn hoá số); **loại** `phan_mem` (5xx) / `tu_choi` (4xx có mã); **trạng thái** `moi → yeu_cau → dang_sua → da_sua | bo_qua`, tự bật `tai_phat` khi lỗi lại sau lúc sửa.
- **Luật (R-ISS-1…6):** `da_sua` bắt buộc commit + test tái hiện · `bo_qua` bắt buộc lý do · nhật ký sửa ghi (lúc, người / máy, đã sửa gì, mục lỗi, commit, kết quả dựng lại) · lưu ở **bảng Postgres** (`core_issues`, `core_issue_events`) thay JSONL · khoá kết nối chỉ đọc danh sách lỗi + đổi trạng thái (không đọc log / chứng từ) · mã lỗi theo `bizcity_errors@1`, câu báo có "Cách sửa".

## 6. Media & lưu trữ tệp — R2 / S3

`bizcity_storage@1` (NC-002) cụ thể hoá (f20):

- **Một API S3-compatible**: Cloudflare R2, AWS S3, MinIO dùng chung trình điều khiển; `local` chỉ cho dev. Cấu hình ở bậc bản cài / site; khoá trong kho bí mật; đổi khoá không mất tệp.
- **Bảng `media`**: `id`, `tenant_id`, `driver`, `bucket`, `key` (`t/<tenant>/<yyyy>/<mm>/<sha>.<ext>`), `mime`, `size`, `sha256` (gộp trùng nội dung), `width / height`, `created_by`, `archived_at`. Gắn với mục / chứng từ qua `document_links` vai `attachment` (một tệp gắn nhiều nơi).
- **Luật (R-MED-1…5):** không link công khai — chỉ link ký có hạn (mặc định 15 phút) · quyền xem = quyền của mục được gắn · tải lên qua presigned PUT, máy chủ kiểm mime + kích thước · hạn giữ theo cài đặt `bizcity.core.storage.retention`, quá hạn vào thùng rác · hạn mức dung lượng theo gói.

## 7. Việc tiếp (open-core PHASE-003)

| Mã | Việc |
|---|---|
| S003-14 | trục chứng từ: `defineDocumentType`, `document_meta`, `document_versions`, `document_activities` (gộp với S003-9 chatter) |
| S003-15 | thanh công cụ + "Tất cả bộ lọc" + cây đơn vị trong `<ListScreen>`; hành động `archive / restore / purge` |
| S003-16 | `bizcity_issues@1` + màn Nhật ký & trace, Lỗi & sửa lỗi (rút từ open-ketoan DEV03 / HT20) |
| S003-17 | `media` + trình điều khiển S3-compatible + màn Media |
| S003-18 | `ledger_ref {book, org_unit_code}` + đọc cây đơn vị; catalog feed từ kế toán + đề xuất mặt hàng / nhóm |
| S003-19 | `Money` / `fx_rate` ở trục chứng từ + spine 1.3 (§8) |

## 8. Đa tiền tệ (Q-ERP-1 — chủ chốt 2026-11-28: **có**)
<!-- [2026-11-28 07:38 PM Johnny Chu - Chu Hoàng Anh] NC-007 §8 — chủ: "có đa tiền tệ" -->

Theo R-CHAIN-0, **tiền tệ hạch toán, danh mục tiền tệ và bảng tỷ giá do kế toán quyết**; lõi chỉ cấp kiểu dữ liệu và luật chung để mọi app ghi giống nhau.

| Thứ | Chuẩn |
|---|---|
| Kiểu tiền | `Money { amount: number, currency: ISO 4217 }` theo quy ước R-MONEY có sẵn ở contracts (`money.ts`: số tiền là number, cộng qua xu, làm tròn nửa xa số 0); VND 0 chữ số lẻ, ngoại tệ theo ISO (USD 2, KWD 3) — `currencyDigits` / `roundCurrency` / `toBaseAmount` |
| Tiền tệ hạch toán | một cho mỗi sổ (`book`) — mặc định VND (`bizcity.core.currency`, lớp A, đặt ở bậc bản cài / sổ); app vận hành đọc từ `ledger_ref.book` |
| Đầu chứng từ | `currency` (mặc định = tiền hạch toán), `fx_rate` (số tiền hạch toán / 1 đơn vị ngoại tệ, `numeric(18,6)`), `fx_rate_date`, `fx_rate_source` (`ketoan` / `nhap-tay`) |
| Dòng chứng từ / dòng sổ | **giữ cả hai**: `amount` (tiền hạch toán) + `amount_fc` (nguyên tệ) + `currency`; tổng tiền hạch toán tính một lần ở máy chủ, làm tròn theo dòng rồi cộng (không làm tròn tổng) |
| Bảng tỷ giá | `fx_rates(book, currency, rate_date, rate_buy, rate_sell, rate_transfer, source)` **ở kế toán**; app đọc qua changefeed như danh mục |
| Chốt tỷ giá | tỷ giá lấy lúc lập chứng từ, **đóng băng khi duyệt** (sửa sau duyệt = phiên bản mới, R-DOCX-3) |
| Đánh giá lại cuối kỳ | chỉ ở kế toán (`ledger.fx`: chênh lệch tỷ giá đã / chưa thực hiện); app vận hành không tự tính chênh lệch |
| Hiển thị | giá bán / bảng giá theo tiền tệ của bảng giá; danh sách có cột Tiền tệ + Tỷ giá khi tenant bật ngoại tệ; `sums` của `bizcity_list@1` tính theo tiền hạch toán, kèm tổng nguyên tệ khi lọc một tiền tệ |

Luật **R-FX-1…6**: (1) mọi số tiền đi kèm `currency` ở API / sự kiện / xuất JSON · (2) không cộng hai tiền tệ khác nhau trừ khi đã quy về tiền hạch toán · (3) `fx_rate` > 0, bắt buộc khi `currency` ≠ tiền hạch toán · (4) chứng từ gửi sang kế toán mang đủ `currency`, `amount_fc`, `fx_rate` · (5) tỷ giá do kế toán cấp; nhập tay phải có lý do và quyền · (6) spine 1.3 thêm `Money` + `FxLine` (schema + vector + spine-check cùng PR, R-PLAT-6) — việc S-FX-1.

## Nhật ký

- 2026-11-28: mở NC-007; chốt Q-NC6-1…5 theo R-CHAIN-0; mockup f14…f20.
- 2026-11-28: chủ duyệt mockup f14…f20; chốt Q-ERP-1 — có đa tiền tệ (§8); Q-UX-1 theo mockup đã duyệt (mỗi app một màu nhấn, đỏ brand chỉ cho logo).
- 2026-11-28: §8 sửa kiểu tiền theo R-MONEY có sẵn (number, không phải chuỗi); hiện thực ở open-core #17 (S003-14, S003-19). open-ketoan chưa chạy migration lõi 0005 — thêm bản tương đương ≥ 0185 qua R-FLOW.
