# ADR-0004: Thư viện cộng đồng — GitHub là nguồn sự thật, sổ sự kiện chỉ thêm tách khỏi CPT WordPress, manifest ký

<!-- [2026-12-11 01:12 PM Johnny Chu - Chu Hoàng Anh] LCL-C01 — ghi thành ADR các quyết định kiến trúc của đặc tả V4 (PHASE-005 · 32 §1–§3, §6; chủ duyệt về nguyên tắc 2026-12-11, "duyệt, merge nhé"). Không thêm quyết định mới; các câu còn mở (Q-LCL-9…12) giữ nguyên là câu mở. -->

**Trạng thái:** **Chấp nhận** — theo đặc tả V4 chủ duyệt về nguyên tắc 2026-12-11 (PHASE-005 · 32); phần hiện thực theo lát · **Ngày:** 2026-12-11 · **Mức:** K1 (hợp đồng + bộ kiểm, không đổi hành vi app nào) · **Phase:** [PHASE-005](../phases/PHASE-005-LEAN-CODE/README.md) · [32 — tracking cộng đồng](../phases/PHASE-005-LEAN-CODE/32-COMMUNITY-TRACKING-SECURITY.md) lát LCL-C01

## Bối cảnh

Bizcity Open Library đã có dữ liệu tĩnh theo bản phát hành (`library/`, ADR-0003) và một shortcode chỉ đọc ở `bizcity.vn/developers/` (bizcity-web #4). V4 thêm lớp cộng đồng: dòng hoạt động PR / merge / release, trang tài sản, người đóng góp, bình luận, xếp hạng. Lớp này sống trên WordPress, nơi dễ bị ghi sai, bị XSS, bị đầu độc dữ liệu, và có `postmeta` không hợp làm kho sự kiện tần suất cao.

Cần chốt **ranh giới dữ liệu** trước khi viết plugin: ai là nguồn sự thật, sự kiện nằm ở đâu, WordPress được làm gì, bên đọc tin snapshot bằng cách nào.

## Quyết định

1. **GitHub là nguồn sự thật** của mã, PR, review, release, artifact đã duyệt. bizcity-platform là nơi xuất bản và giữ bộ kiểm. Evidence / Failure Ledger là nguồn kết quả kiểm chứng duy nhất. **WordPress là projection** (mô hình đọc) cộng lớp cộng đồng; chỉ là nguồn gốc của bình luận / phản hồi của chính nó. Plugin **không có quyền ghi vào GitHub** ở MVP. WordPress không nằm trên đường ghi sổ hay đường chạy của app.
2. **Hai kho tách nhau trong WordPress:**
   - **CPT** (`bol_library`, `bol_asset`, `bol_release`, `bol_contributor`, tuỳ chọn `bol_discussion`) cho permalink, SEO, kiểm duyệt, UX. Một CPT mỗi tài sản, không mỗi phiên bản. CPT **dựng lại được** từ manifest + sổ; không ai sửa tay projection của GitHub.
   - **Sổ sự kiện chỉ thêm** (bảng kỹ thuật `bol_events`, `bol_sync_queue`, `bol_asset_versions`, `bol_generations`, tuỳ `bol_metric_daily`) cho dòng hoạt động, khử trùng, đối soát, replay. **Không** dùng `postmeta` làm kho sự kiện hay cơ chế unique / idempotency.
3. **Hợp đồng ranh giới là [`bizcity_library_activity@1`](../standard/BIZCITY-LIBRARY-ACTIVITY-v1.md).** Mọi bên phát (webhook GitHub, publisher, WordPress, đo tự nguyện) chuẩn hoá về khuôn này trước khi vào sổ. Khoá `(source, repo_id, upstream_key)`, `event_id` suy từ khoá; trùng cùng băm = một sự kiện, trùng khác băm = quarantine. Sửa / rút lại = sự kiện mới có `supersedes`. Tự khai không bao giờ là verified.
4. **Snapshot đi kèm manifest `bizcity_library_manifest@1`**: băm + cỡ từng tệp, phạm vi, SHA nguồn, SHA publisher, thế hệ, ký ed25519. Bên đọc kiểm bằng **khoá tin cậy lưu ngoài dữ liệu tải về**; checksum đơn thuần không chứng minh nguồn. Chỉ thế hệ `VERIFIED` được kích hoạt; thế hệ lỗi ⇒ giữ bản tốt gần nhất, hiện STALE / QUARANTINED.
5. **Một plugin, một danh mục:** lớp cộng đồng dùng lại shortcode `[bizcity_open_library]` hiện có qua migration / adapter, không mở danh mục thứ hai. Nơi đặt plugin (repo mới hay bizcity-web) là **Q-LCL-9, chưa chốt**.
   <!-- [2026-12-11 05:29 PM Johnny Chu - Chu Hoàng Anh] LCL-C03 — Q-LCL-9 / Q-LCL-10 chủ chốt 2026-12-11 --> **Đã chốt 2026-12-11:** repo mới `hoanganh8389/tracking-open-library` (Q-LCL-9); `/tracking-open-library/` (cộng đồng) và `/developers/` (API) chung đường tài sản `/tracking-open-library/<library>/<asset>/` (Q-LCL-10). Shortcode chuyển vào plugin.
6. **Bộ kiểm hợp đồng ở bizcity-platform** (`tools/library-activity.mjs`, SC-LA-1 / SC-LA-2 trong `npm test`), không phụ thuộc gói ngoài (R-PLAT-5). Plugin PHP hiện thực lại luật R-LA-* / R-LM-* và chạy **cùng bộ vector** để hai bên không lệch nhau.

## Hệ quả

- Lát C01 chỉ có hợp đồng + bộ kiểm + vector; chưa có bên phát hay bên nhận thật. Không ghi "đạt" cho tracking.
- <!-- [2026-12-11 05:29 PM Johnny Chu - Chu Hoàng Anh] LCL-C03 --> Lát C03: manifest `library/manifest.json` còn **UNSIGNED** (Q-LCL-12) ⇒ theo qđ 4 plugin không kích hoạt thế hệ trên production; `BOL_ALLOW_UNSIGNED` chỉ có hiệu lực khi môi trường WP không phải production (staging), hiện huy hiệu "chưa ký".
- Ký thật cần publisher chạy trên nhánh bảo vệ với danh tính / khoá được chủ chọn (Q-LCL-12). GitHub Actions đang khoá thanh toán, nên lát C02 có thể phải ký từ máy được chỉ định; khi đó tệp khoá tin cậy ghi đúng `publisher_repo_slug`, và khoá thu hồi được.
- Plugin sẽ cần bản PHP của R-LA-2 (băm `canon`) giống hệt bản Node; vector là chuẩn đối chiếu.
- Chuỗi băm giữa các sự kiện để "tuỳ giai đoạn" như V4; chỉ thêm khi có mốc lưu độc lập (manifest ký trên GitHub).

## Phương án đã bỏ

- **Sự kiện trong `postmeta` / bình luận WP:** không có unique, khó khử trùng, khó dựng lại, lẫn dữ liệu người dùng với dữ liệu GitHub.
- **WordPress là nguồn và ghi ngược lên GitHub:** mở đường ghi trái phép và vòng đồng bộ hai chiều; V4 để ghi ngược sau, cần đồng ý rõ + ADR riêng.
- **Chỉ dùng checksum, không chữ ký:** không chứng minh nguồn; kẻ sửa artifact sửa luôn checksum.
- **Lấy URL artifact từ payload webhook:** mở SSRF; worker chỉ kéo từ host + đường đã cấu hình.
- **Dịch vụ / CSDL riêng ngoài WordPress cho sổ sự kiện:** thêm hạ tầng khi quy mô chưa cần; bảng WP có tiền tố + dbDelta đủ cho MVP, đổi được sau nhờ hợp đồng ranh giới.
