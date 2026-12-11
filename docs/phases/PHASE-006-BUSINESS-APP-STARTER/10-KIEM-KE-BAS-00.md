# PHASE-006 · 10 — Kiểm kê BAS-00

<!-- [2026-12-11 09:27 PM Johnny Chu - Chu Hoàng Anh] BAS-00 — PHASE-006 W0: Bizcity Business App Starter — kiểm kê, quyết định chờ chủ duyệt, gói việc -->

> Đọc trên `origin/main` ngày 2026-12-11: bizcity-platform `b346341`, open-silk `7aa8748b`, opensilk-skills `70608dd`. Chỉ ghi điều đã xác minh bằng tệp / lệnh; chỗ chưa xác minh ghi rõ.

## 1. Nguồn chuẩn Starter dẫn tới — đều có

| Tệp | Có trên main |
|---|---|
| `docs/standard/BIZCITY-APP-SKELETON-v1.md` | ✔ |
| `docs/standard/BIZCITY-CORE-FIRST-v1.md` | ✔ |
| `docs/standard/BIZCITY-CAPABILITY-LEARNING-v1.md` | ✔ |
| `docs/standard/BIZCITY-CODE-QUALITY-v1.md` | ✔ |
| `docs/standard/BIZCITY-VERIFICATION-RUN-v1.md` | ✔ |
| `docs/canon/LEAN-DUAL-TRUST-CANON.md` | ✔ |
| `skills/library-first/SKILL.md` | ✔ |
| open-silk `docs/LOI-DA-GAP.md` | ✔ |

## 2. Công cụ Starter nhắc tới

| Starter gọi là | Thực tế | Ghi chú |
|---|---|---|
| `library-agent.mjs search` | ✔ `tools/library-agent.mjs` | chưa có nhận diện bản ghim không có chỉ mục (§3) |
| `symbol-inventory.mjs find / advise` | ✔ `tools/symbol-inventory.mjs` | `index --check`, `check` đã trong chuỗi `npm test` |
| `agents-block.mjs` | ✔ `tools/agents-block.mjs` | khối chung ở `templates/loi-truoc/` |
| `standard-check`, `capability-check` | ✔ `tools/standard-check.mjs`, `tools/capability-check.mjs` | chỗ mở rộng cho cổng INIT / DISCOVER (BAS-04) |
| `check-library` | ✔ là **lệnh con** `tools/library-activity.mjs check-library`, không phải tệp riêng | Starter cần ghi đúng tên lệnh |
| open-silk `tim-loi.mjs` | ✔ `tools/tim-loi.mjs` | chạy trên checkout đúng tag |
| `templates/business-app-starter/` | ✘ chưa có | việc BAS-02 |

## 3. Chỉ mục Open Library so với bản lõi đã phát hành

| Bản open-silk | Phát hành | Có trong `library/index.json` | symbol / có tóm tắt / có vai |
|---|---|---|---|
| 0.8.0-beta.16 | 2026-12-10 | ✔ | 604 / 316 / 0 |
| 0.8.0-beta.17 | 2026-12-10 | ✔ | 608 / 318 / 0 |
| 0.8.0-beta.18 | 2026-12-10 | ✔ (`latest`) | 608 / 318 / 0 |
| 0.8.0-beta.19 | 2026-12-11 | **✘** | — |
| 0.8.0-beta.20 | 2026-12-11 | **✘** | — |

- Khớp số Starter ghi (608 symbol, 318 có tóm tắt, 0 có `@bizcity-role`).
- Phạm vi: `library/allowlist.json` cho open-silk gồm **3 gói** — `@bizcity/contracts`, `@bizcity/module-sdk`, `@bizcity/testing` (chủ duyệt #116). `@bizcity/cli` đã nằm trong bản phát hành lõi từ beta.10 nhưng chưa trong allowlist; `@bizcity/platform` (exports dạng `./*`), `@bizcity/server`, `@bizcity/web-shell` chưa có.
- Hệ quả: app ghim beta.19 / beta.20 tra thư viện sẽ nhận kết quả của beta.18 mà không được báo — việc BAS-01.

## 4. Lối khởi tạo app đang có — không dựng cái thứ hai

| Lối | Ở đâu | Làm gì |
|---|---|---|
| `opensilk-start` | opensilk-skills `skills/opensilk-start` | chọn kit theo nhu cầu |
| `opensilk-init` | opensilk-skills `skills/opensilk-init` | hiểu nhu cầu (không ghi), `opensilk.mjs plan --need …` tách `reuse` (có `status`, `limits`, tệp cần đọc) / `notYetAvailable` / `customWork` / `blockers`; tin đúng những gì `opensilk.json` ghim (repo, commit, license, sha256) |
| UAR template | open-silk `templates/tarball-app`, `templates/extension-app` | app chạy được trên Runner, cài lõi từ tarball |
| CLI | open-silk `@bizcity/cli` `template list / check / digest / create`, `module new` | tạo app / module theo template có digest |
| Open-Setup | repo `open-setup` | cài đặt / vận hành; điểm rollout BAS-06 |

`opensilk.mjs plan` đã gần với "capability map" của Starter (reuse / chưa có / tự làm). Chênh lệch cần nối ở BAS-03: chưa có cột query / release / locator đã xác minh, chưa có quyết định REUSE / ADAPT / A / B / C, chưa đối chiếu `library-agent` theo bản ghim, chưa ghi vào tệp `docs/CAPABILITY-MAP.md` của app.

## 5. Chưa xác minh trong BAS-00

- Trang `bizcity.vn/open-library/`, `/tracking-open-library/`, `/developers/`: kiến trúc đã chốt (PHASE-005 Q-LCL-10), **không** kiểm đã triển khai.
- Hành vi `opensilk-init` khi repo đã có nội dung (AT-02): chưa chạy thử.
- Độ chính xác tra cứu VI / EN (hit@5): dùng EVAL hiện có của `library-agent`, chưa đo trên bản ghim beta.20.
