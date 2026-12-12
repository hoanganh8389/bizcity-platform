# PHASE-007 · 20 — Kiểm kê cho Open Agent Network

<!-- [2026-12-12 06:29 PM Johnny Chu - Chu Hoàng Anh] MAT-10a — kiểm kê trên origin/main của sáu repo, theo yêu cầu v1.6 của chủ 2026-12-12 -->

Đọc trên `origin/main` ngày 2026-12-12: open-silk, bizcity-platform, tracking-open-library, open-ketoan, open-kiot, open-cake, opensilk-agent-kit, opensilk-growth, opensilk-skills.

## 1. Đã có, dùng lại

| Cần | Đã có ở đâu | Ghi chú |
|---|---|---|
| Sổ sự kiện chỉ thêm, khoá bất biến, chống trùng, rút lại, cách ly xung đột, dựng lại | `bizcity_library_activity@1` (R-LA-1…13); plugin `bol_events`, `bol_sync_queue` có khoá duy nhất | không cần sổ thứ hai |
| Nhận webhook có HMAC, hàng đợi bền, bù sự kiện sót qua API | plugin: `class-tol-webhook`, `-worker`, `-reconcile` | chưa nối webhook thật (Q-LCL-11) |
| Sao lưu, khôi phục sổ; trang dựng lại được; giữ bản tốt cuối | `wp tol export / import / replay`, `bol_generations` | đã có test khứ hồi và sửa trộm |
| Dữ liệu ký và kiểm được | `library/manifest.json`, ed25519 | — |
| Tra cứu cho agent, đúng bản ghim, có biên nhận chạy lại được | `library-agent search --receipt`, REST `agent/search` | biên nhận mới có từ 2026-12-12 |
| Nhận hồ sơ người bằng GitHub | R-LA-23, `class-tol-oauth` | cần client ID của chủ |
| Bằng chứng chạy test | `@bizcity/testing/evidence` (ADR-0016 open-silk) | mã lượt đưa vào biên nhận agent |
| Vòng học, phân loại, đường A / B / C | CLL, Failure Ledger, `capability-check` | — |
| Lối khởi tạo app | `opensilk.mjs starter` ở bốn kit, skill `opensilk-init`, `templates/tarball-app` | chỗ cắm cầu nối |
| Danh mục repo, mô tả, chủ đề | opensilk-growth `registry/repositories.json` | chỉ repo của chủ |

## 2. Thiếu thật

| Thiếu | Repo chịu trách nhiệm |
|---|---|
| Danh tính agent bền, không phụ thuộc phiên, model, máy chủ | **open-agent** (mới) |
| Biên nhận đóng góp có chữ ký; luật kiểm | bizcity-platform giữ hợp đồng, vector, bộ kiểm; open-agent tạo biên nhận |
| Chủ repo ngoài nhận agent và đồng ý chia sẻ mà không cần tài khoản | bizcity-platform (hợp đồng) · open-agent (lệnh) |
| Theo dõi repo ngoài danh sách năm repo | bizcity-platform: `library/repos.json` thêm nấc; tracking-open-library: đọc theo lịch |
| Trang repo, trang agent, dòng hoạt động của agent | tracking-open-library |
| Bảng cơ hội cho agent | bizcity-platform: `library/_agent/candidates.json` đã có 42 ứng viên, thiếu chỗ hiện |

## 3. Trùng hoặc va chạm trong bản đề xuất

| Chỗ | Va chạm | Cách xử lý |
|---|---|---|
| Ghi công agent | Q-LCL-7, R-STD-LCQ-15, R-NO-AI-ATTRIBUTION: **không** ghi agent / model ở commit, PR, hồ sơ người đóng góp | giữ nguyên ba chỗ đó. Ghi công agent nằm riêng, trong biên nhận và trang thư viện: [ADR-0005](../../adr/ADR-0005-danh-tinh-va-ghi-cong-agent.md), **chờ duyệt** |
| KPI `ZF01`–`ZF10` | trùng mã `ZF01`–`ZF09` của danh mục | đổi thành `ZB` |
| Nấc "L1–L6" | đã chốt M1–M6 (Q-MAT-1) | dùng M |
| Đăng ký repo qua website | Q-LCL-15: WordPress không mở đường ghi mới | đồng ý bằng một tệp trong repo của họ |
| Bảng điểm có trọng số | Q-LCL-13, R-LA-24: giữ `bol_rank@1`, không điểm tổng | hiện số đếm trước; điểm chờ duyệt riêng ([23](23-DANH-TIENG-VA-THUOC-DO.md)) |
| PostgreSQL riêng cho open-agent | chưa có nhu cầu | không dựng; open-agent không có máy chủ |
| Kho mã Open Social riêng | chưa có người dùng | làm trong plugin |
| GitHub App bắt buộc | không cần để chạy | tuỳ chọn, cho repo muốn cập nhật nhanh |

## 4. Việc đang làm của người khác

Không đụng tới: open-ketoan PHASE-044 / 045 / 046, MUA-HANG TACHZ, phần biểu đồ bán hàng; open-silk lane R và T. Open Agent không sửa tệp nào của các việc này.
