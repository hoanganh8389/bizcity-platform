# PHASE-005 · 33 — LCL-C06: ma trận red-team và cổng lên sản xuất

<!-- [2026-12-11 07:24 PM Johnny Chu - Chu Hoàng Anh] LCL-C06 — ma trận nghiệm thu §10 ↔ test, cổng lên sản xuất -->

> **Trạng thái:** mã C06 ☑ (tracking-open-library 0.4.0, PR #3). Sản xuất ☐: chờ cổng ở §3.
> **Biên bản đầy đủ** (phát hiện, cách sửa, smoke red-team, hiệu năng): [tracking-open-library `docs/security-review-c06.md`](https://github.com/hoanganh8389/tracking-open-library/blob/main/docs/security-review-c06.md).

## 1. Ma trận: từng mục [32 §10](32-COMMUNITY-TRACKING-SECURITY.md) và thứ kiểm nó

Ký hiệu:
- **☑ có kiểm**: test tự động hoặc bước red-team đã ghi sẽ hỏng nếu mục này hỏng.
- **◐ một phần**: mới kiểm được một phần của mục.
- **☐ thiếu**: chưa có kiểm.

| §10 | Mục | Trạng thái | Bằng chứng | Còn thiếu |
|---|---|---|---|---|
| 1 | Trạng thái PR, merged ≠ phát hành, ghim bản, CI lỗi không xuất bản | ◐ | 64 vector + plugin T3 (23 ca GitHub); đối soát suy `merged` từ `merged_at` (T10, có thử đột biến); `symbol-inventory merged` ≠ bản phát hành (C02) | Chưa kiểm "CI lỗi không xuất bản snapshot verified": xuất bản còn làm tay khi Actions bị khoá thanh toán (Q-LCL-12) |
| 2 | Giao trùng, cùng ID khác thân, sai chữ ký, repo lạ, thiếu header, sai thứ tự | ☑ | Vector R-LA-10/13; T7 cổng webhook; T10 chữ ký và header sự kiện độc; T11 dấu xuống dòng cuối; smoke bước 4 (dồn dập ⇒ 429) | — |
| 3 | Mất webhook ⇒ đối soát; hạn mức API ⇒ lùi dần; sập giữa thế hệ; replay khớp | ☑ | T10 (đối soát, lùi dần); smoke bước 6 (hết hạn thuê, đủ số lần thử), 7 (replay và sao lưu / khôi phục cùng băm), 9 (kích hoạt hỏng ⇒ quay lui), 10 (đối soát thật với GitHub, chạy lại không thêm) | — |
| 4 | Artifact bị sửa, publisher không tin cậy, lệch SHA, sai khuôn, JSON quá cỡ / quá sâu, phiên bản lạ ⇒ cách ly | ☑ | Vector R-LM-2…7; T4, T6; T10 (7 đường độc, khuôn @2, generation là chuỗi, `sha: main`, JSON sâu 200 tầng) | — |
| 5 | XSS ở HTML / thuộc tính / REST / feed / đệm / quản trị; không chạy shortcode; tham số SQL; SSRF / đi ngược thư mục / chuyển hướng | ☑ | Smoke bước 8 (thế hệ độc, payload ở mọi trường chữ; dò trang, REST, quản trị ⇒ 0 chỗ chưa thoát); smoke bình luận (C04); `wp_safe_remote_get` không chuyển hướng + danh sách host (T6); `valid_rel` (T11); mọi câu SQL qua `prepare` / ép số nguyên (rà mã) | Chưa chạy bộ fuzz SQL injection; hiện dựa vào rà mã |
| 6 | PR độc không lấy được secret xuất bản / token có quyền ghi; workflow không tin cậy không xuất bản; test đổi phụ thuộc; quét bảo mật + rà tay | ☐ | Xuất bản làm tay; plugin không giữ token GitHub nào (chỉ đọc, đối soát không xác thực) | Cần Q-LCL-12 (danh tính ký, workflow) và **người rà bảo mật** |
| 7 | Prompt injection không tới endpoint agent; agent chỉ đọc dữ liệu | ☑ | R-LA-15 (withheld), T9 (608 bản ghi), smoke REST (bình luận không bao giờ lên `agent/*`); smoke bước 8 (payload trên route agent chỉ là dữ liệu JSON); API chỉ GET | Chưa chạy red-team trên hành vi công cụ thật của agent (nửa sau §10.7) |
| 8 | Vai người đóng góp, không lộ email, người merge ≠ tác giả; OAuth giả / CSRF; đọc ẩn danh; kiểm duyệt | ◐ | T8 (người merge ≠ tác giả); smoke C04 (kiểm duyệt, nonce báo cáo); C06: trang người đóng góp chỉ cho người đáng tin, `noindex`, xoá người báo khi duyệt lại | OAuth thuộc C07 (chưa làm) |
| 9 | Import tĩnh và số lần gọi, alias, cạnh chưa rõ, phiên bản phụ thuộc, khử trùng, ngày theo múi giờ, runtime hiện "chưa đo" | ◐ | C02 `uses` (alias ⇒ mã chuẩn, ghim phiên bản); T8 (ranh giới ngày giờ VN, `not_measured`) | Đo runtime thuộc C07 |
| 10 | Permalink giữ khi đổi tên, tombstone, chủ không đổi, không trùng giữa các thế hệ, allowlist công khai / agent | ◐ | Slug = tên + băm mã (ổn định); C06 sửa lỗi hai tài sản chỉ khác hoa thường dùng chung bài; T9 allowlist; bài vắng mặt ⇒ nháp, không xoá | Tombstone tài sản bị gỡ: mới chuyển nháp, chưa có trang "đã gỡ" |
| 11 | Xếp hạng tái lập từ sổ + phiên bản thuật toán; spam không thổi phồng; rút lại được áp; giải thích độ phủ | ☑ | T8 (đảo thứ tự đầu vào cùng kết quả, trùng / xung đột không tính, rút lại được áp); T11 (feed từ đệm bằng feed tính lại); docs/ranking.md | Q-LCL-13 (cách tính người review) còn mở |
| 12 | Bằng chứng từng ca kèm SHA / phiên bản công cụ; p95 nạp, đồng bộ, trang, hàng đợi | ◐ | `security-review-c06.md` (các bước smoke, p95 ở 319 và 7.819 sự kiện, độ trễ hàng đợi, thông lượng worker) | Chưa có bản ghi `bizcity_verification_run@1` (lượt chạy làm tay); chưa đo p95 trên hosting thật; **G-PERF-1**: mỗi lượt xem trang nạp cả tập live (khoảng 85 MB ở 8 nghìn sự kiện) |

**Đếm:** 6 ☑ · 5 ◐ · 1 ☐.

## 2. Khoảng trống còn mở sau C06

| Mã | Khoảng trống | Ai | Chặn sản xuất? |
|---|---|---|---|
| G-SEC-1 | Người rà bảo mật ký duyệt (§10.6) | chủ chọn người rà | **có** |
| G-SIGN-1 | Manifest có chữ ký, để sản xuất chỉ nhận `VERIFIED` (ADR-0004 qđ 4) | Q-LCL-12 | **có** |
| G-INFRA-1 | GitHub App / secret webhook, quyền admin WP staging và sản xuất | Q-LCL-11 | **có** |
| G-RANK-1 | Chỉ tính `pr.reviewed` với một số giá trị `author_association` (`bol_rank@2`) | Q-LCL-13 | không; luật hiện hành đã ghi rõ |
| G-PERF-1 | Lọc feed bằng SQL thay vì nạp cả tập live mỗi lượt xem | C07 hoặc sau | không, khi dưới khoảng 10 nghìn sự kiện |
| G-TOMB-1 | Trang tombstone công khai cho tài sản bị gỡ | C07 hoặc sau | không |
| G-CI-1 | "CI lỗi không xuất bản" (§10.1), khi xuất bản chạy bằng workflow | sau Q-LCL-12 | không |

## 3. Cổng lên sản xuất (phải ☑ hết trước khi `WP_ENVIRONMENT_TYPE=production` phục vụ dữ liệu)

- [ ] Manifest ký bằng danh tính đã thống nhất; đặt `BOL_TRUSTED_KEYS`; plugin hiện `VERIFIED` (G-SIGN-1, Q-LCL-12).
- [ ] Secret webhook ≥ 20 ký tự trong `wp-config.php`, GitHub App cài cho các repo theo dõi (G-INFRA-1, Q-LCL-11).
- [ ] Người rà bảo mật rà tracking-open-library ở tag phát hành, có biên bản phát hiện (G-SEC-1).
- [ ] Trên staging, chạy lại các bước smoke của `security-review-c06.md` trên chính hosting (không phải Docker); ghi p95, độ trễ hàng đợi, bộ nhớ.
- [ ] `memory_limit` ≥ 128 MB (≥ 256 MB khi trên khoảng 10 nghìn sự kiện); sau proxy, `REMOTE_ADDR` là máy khách thật (docs/configuration.md).
- [ ] Sao lưu trước khi mở: `wp tol export`, giữ tệp ngoài máy chủ; diễn tập khôi phục trên staging ra `same: true`.
- [ ] Kế hoạch lùi: tắt plugin giữ nguyên dữ liệu (gỡ không xoá gì trừ khi `BOL_UNINSTALL_DROP`).
