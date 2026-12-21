# Bộ canon Bizcity — luật cấp hệ và tầm nhìn chung

<!-- [2026-12-05 03:14 PM Johnny Chu - Chu Hoàng Anh] CANON-HOME-2 — chủ chốt 2026-12-05: canon chung chuẩn hoá về bizcity-platform để điều phối tầm nhìn chung, xuyên suốt giữa các repo; bốn tài liệu luật cấp hệ dời từ open-hub (private). -->

Luật chung đứng **trên** mọi repo Bizcity Open và OpenSilk. Repo sản phẩm chỉ trỏ về đây, không giữ bản sao. Thứ bậc: canon (thư mục này) > bản đồ chuẩn [`docs/standard/`](../standard/README.md) > `docs/00-CANON.md` của từng repo > luật `R-*` của repo > phase.

| Tài liệu | Một câu |
|---|---|
| [Chiến lược Agent-Centric](../strategy/BIZCITY-AGENT-CENTRIC-STRATEGY.md) | **tầm nhìn chung**: *The default foundation for AI-built business applications* — agent điều phối, ngữ cảnh là tài sản; Zero Friction tám cấp, Business Registry, Growth Flywheel, SEO ba chiều, lộ trình D0–D365 |
| [Bảng chỉ số áp dụng](../standard/BIZCITY-ADOPTION-SCOREBOARD-v1.md) | 59 chỉ số máy đọc, mục tiêu D30–D365 (đề xuất R&D), không số giả, cổng bắt buộc fail-closed; bảng công khai ở opensilk-growth |
| [Lean Dual Trust](LEAN-DUAL-TRUST-CANON.md) <!-- [2026-12-05 05:57 PM Johnny Chu - Chu Hoàng Anh] CANON-LDT --> | **USP và ràng buộc kiến trúc**: OpenSilk giữ Technical Trust, Open-Kế toán giữ Financial Trust; bảy luật LDT-01..07 (Zero Core Duplication, Minimal Kernel, Business as Extension, API/MCP First, Pay for What You Use, Stable Contracts, Trust Without Bloat), core admission, `accounting_applicability`, biên nhận work item; *Small Core. Unlimited Business.* |
| [Failure Ledger](FAILURE-LEDGER-CANON.md) | mỗi lỗi đã xác nhận thành tài sản kiểm chứng: FL-01..12, vòng đời hai trục (resolution / learning), dùng lại sổ lỗi đang có (LOI-DA-GAP, RULE-REVIEW W-*), không dịch vụ mới |
| [Business Accountability](BUSINESS-ACCOUNTABILITY-CANON.md) <!-- [2026-12-21 09:52 PM Johnny Chu - Chu Hoàng Anh] CANON-BA — chủ duyệt 2026-12-21 --> | BA-01..13: mọi việc có người chịu trách nhiệm, hạn, căn cứ và kết quả chốt ngày; chốt theo trạng thái, không theo tỷ lệ |
| [Dual Trust UI](DUAL-TRUST-UI-STANDARD.md) | trải nghiệm tin cậy dùng chung trong View Framework: DTUI-01..14, Trust Entry / Trust Center / Evidence Drawer / Action Preview / Setup Receipt, không dấu tích xanh tự khai |
| [DX/AX Foundation](../strategy/OPENSILK-DX-AX-FOUNDATION.md) | một yêu cầu → mockup → app chạy → sửa dần; template / module drop-in, doctor, SLO đo thật (đặc tả 2026-12-03, trạng thái theo bằng chứng) |
| [Bản đồ chỉ số Lean Dual Trust + thẻ chấm review core](../standard/metrics/LEAN-DUAL-TRUST-SCOREBOARD-MAP.md) | LDT-K01..K23, North Star Failure Ledger, chỉ số Dual Trust UI ánh xạ sang 59 chỉ số đang có; thẻ chấm một thay đổi core theo bảy luật, không điểm trung bình |
| [BIZCITY-OPEN-CANON-v1.md](BIZCITY-OPEN-CANON-v1.md) | canon chính: vì sao, lời hứa thị trường, repo điều phối, **ba vai nền** (R-CANON-17), một app một trục, **bốn trục dữ liệu**, trụ cột xuyên doanh nghiệp (R-CANON-18), một chuẩn REST + React (R-CANON-19), năm nguyên tắc sổ, hợp đồng, khuôn Open App, nghiệm thu toàn hệ |
| [CHUAN-TAI-SU-DUNG-NANG-LUC.md](CHUAN-TAI-SU-DUNG-NANG-LUC.md) | một action ⇒ REST + MCP + React + sự kiện; bậc thang tái sử dụng 0–6; khuôn màn React |
| [CHUAN-DU-LIEU-TRUC-VA-LOP-MEM.md](CHUAN-DU-LIEU-TRUC-VA-LOP-MEM.md) | trục cứng chuẩn hoá; lớp mềm kiểu WordPress (`options`, `user_meta`, `entity_meta`, `record_types`) có registry và ngưỡng thăng cấp |
| [KE-HOACH-GOI-CHUNG-BIZCITY-PLATFORM.md](KE-HOACH-GOI-CHUNG-BIZCITY-PLATFORM.md) | gói chung `@bizcity/*` một nguồn (nay ở open-core / open-silk); quyết định D-PLAT-1…6, luật R-PLAT-1…5 |
| [`bizcity_spine@1`](../standard/BIZCITY-SPINE-v1.md) · [bản đồ chuẩn nền](../standard/README.md) | xương sống xuyên app (tám trục định danh) · tầng chuẩn kỹ thuật giữa canon và luật từng repo |

**Ở lại open-hub (private, tài liệu sản phẩm và kinh doanh):** mô hình kinh doanh B2B, OPEN-HUB CORE / CLIENT, Hub thành công, chuẩn Hub ngành, hồ sơ cơ sở của hub ngành.

**Đổi canon:** PR vào `docs/canon/` của repo này, bump phiên bản, ghi "repo nào phải sửa gì", chủ dự án duyệt. Repo con trỏ về `https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/canon/` (bộ kiểm `standard-check` SC-STD-1; liên kết cũ về open-hub chỉ còn được cảnh báo).

<!-- [2026-12-13 04:59 PM Johnny Chu - Chu Hoàng Anh] MAT-11 -->
- [SILK-THREAD-CANON](SILK-THREAD-CANON.md) — đề xuất: One Business Intent. One Silk Thread.
