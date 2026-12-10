# PHASE-005 · 20 — Kiểm kê LCQ-00

<!-- [2026-12-10 08:06 PM Johnny Chu - Chu Hoàng Anh] LCQ-00 — báo cáo kiểm kê trước khi viết mã: hiện trạng ba repo, đo thử open-ketoan bằng công cụ có sẵn, quyết định cần chủ chốt (đã chốt Q-LCQ-1…4 ngày 2026-12-10). -->

> Đọc trên `origin/main`: bizcity-platform `632ba20`, open-silk `a62d9339`, open-ketoan ≈ `5cb80c67` (2026-12-10). Số đo §3 là **đo thử**, chưa phải sổ nợ ban đầu đã duyệt (sổ nợ là việc LCQ-04).

## 1. Kiểm kê: dùng lại / mở rộng / bỏ

| Thứ đang có | Ở đâu | Quyết | Lý do |
|---|---|---|---|
| Lean Dual Trust canon, bản đồ KPI | `docs/canon/LEAN-DUAL-TRUST-CANON.md`, `docs/standard/metrics/` | **dùng lại** | LCQ-K03 = PE08, LCQ-K14 = TR01, LCQ-K17 = TR09 — mã mới sẽ đếm hai lần |
| Sổ chuẩn + bộ kiểm | `standards.json`, `tools/standard-check.mjs` (R-PLAT-7) | **mở rộng** | thêm `bizcity_code_quality@1` (T7); không viết canon riêng — nguyên tắc nằm trong chuẩn, đứng dưới LDT |
| Failure Ledger | `skills/failure-ledger/`, `tools/failure-check.mjs` | **dùng lại** | khuôn cho skill / EVAL lean-code; anti-pattern lặp lại ghi vào đây |
| Evidence Ledger | `bizcity_verification_run@1` (T7, nháp), open-silk `ghi-bang-chung.mjs`, `packages/testing/src/evidence/` | **dùng lại** | mỗi lượt quét là một lượt kiểm chứng; không sổ thứ hai |
| Thang Trust-100 | open-silk `docs/trust/trust-rubric.json` 0.6-draft, 9 trụ cột, trọng số đã duyệt | **mở rộng** | chỉ thêm phép kiểm; không đổi trọng số trụ cột |
| Sổ nợ bánh cóc | open-silk `tools/kiem-lean.mjs` + `kiem-lean.no.json` (và `kiem-css`, `kiem-dem`, `kiem-man`, `kiem-loi-da-gap`) | **dùng lại mô hình** | đã có đúng §7 của đặc tả: khớp `key#dấu vân`, chỉ được giảm, `--strict` |
| Cổng ở máy dev | open-ketoan `.githooks/pre-push`, `tests/conformance/baseline.json` | **dùng lại** | chỗ gắn phép so base / head ở pilot |
| ESLint, SonarJS, jscpd, Knip, dependency-cruiser | không repo nào có | **thêm (chỉ dev / CI)** | cần ADR phụ thuộc (R-PLAT-5) |
| Repo `hoanganh8389/lean-code-skill` | chưa tồn tại | **hoãn** | Q-LCQ-2 |
| Phase | platform PHASE-001…004 đã dùng | **PHASE-005** | |

GitHub Actions của tài khoản đang khoá thanh toán: job không chạy ⇒ trong pilot, bằng chứng LOCAL (`verification_run`) là nguồn, như PHASE-004 đã chấp nhận.

## 2. Công cụ đã thử

| Công cụ | Phiên bản | Giấy phép | Dùng cho | Thời gian trên open-ketoan |
|---|---|---|---|---|
| ESLint + typescript-eslint | 9.39.5 · 8.75.0 | MIT | cyclomatic, độ sâu, tham số, độ dài hàm | 64 s (cùng SonarJS) |
| eslint-plugin-sonarjs | 3.0.7 | **LGPL-3.0-only** | cognitive complexity | — |
| jscpd | 4.3.0 | MIT | trùng token | 135 s |
| dependency-cruiser | 16.10.4 | MIT | phụ thuộc vòng, ranh giới | 24 s |

Node 24.15, Windows. Chưa thử: Knip (cần khai lối vào động: module tự nạp, `defineAction`), StrykerJS, fast-check, tinybench, ts-morph, ast-grep — để LCQ-04 / LCQ-07.

## 3. Đo thử open-ketoan

Phạm vi: `apps/*/src`, `modules/**`, `packages/*/src`; bỏ test, `dist`, `.d.ts`. 1.383 tệp TS / TSX, 0 lỗi phân tích cú pháp. Ngưỡng là ngưỡng pilot của đặc tả.

| Chỉ số | Kết quả |
|---|---|
| Cyclomatic > 10 | 1.486 hàm (94 hàm > 50) |
| Cognitive > 15 | 560 hàm (≤ 25: 304 · 26–50: 170 · > 50: 86) |
| Hàm > 50 dòng · lồng > 3 · > 4 tham số | 571 · 193 · 277 |
| Trùng token (≥ 70 token) | **0,81 %** — 204 cụm, 1.837 / 227.081 dòng; ⅔ ở `apps/web/src` |
| Phụ thuộc vòng | **63** cạnh vi phạm / 1.659 module (có trong `packages/kernel/src`) |

Cognitive > 15 theo vùng: `apps/web/src` 221 · `apps/api/src` 157 · `packages/kernel/src` 52 · `modules/pos/api` 34 · `modules/mua-hang/domain` 22.

Điểm nóng (cognitive): `apps/web/src/phan-he/mua-hang/chung-tu/PhieuMuaForm.tsx:152` 819 · `apps/api/src/phan-he/mua-hang/analysis.ts:341` 352 · `apps/api/src/cli/site.ts:64` 344 · `apps/api/src/modules/products/product.routes.ts:425` 246 · `apps/api/src/phan-he/mua-hang/posting.ts:282` 171 (đường ghi sổ — chỉ sửa kèm test đối chiếu bút toán).

**Đọc số cho đúng:**

- Component React tính độ phức tạp cho cả hàm render; một form lớn là một "hàm".
- Phần lớn điểm nóng nằm trong `phan-he/` đóng băng (ADR-0024 của open-ketoan): trả nợ đi cùng đợt chuyển sang `modules/`, không mở refactor riêng.
- Đây là số trên một bản xuất `origin/main`, chạy một lần; chưa có dấu vân, chưa phân loại dương tính giả.

**Kết luận:** ngưỡng tuyệt đối không bật được với mã cũ; chỉ bật được bánh cóc chặn nợ **mới / tăng** (Q-LCQ-4).

## 4. Khoảng trống

1. Chưa có khuôn báo cáo / sổ nợ / ngoại lệ máy đọc (LCQ-02).
2. Chưa có phép so base / head độc lập với analyzer; `kiem-lean` so trên một lần quét, không theo symbol, không xử lý đổi tên / dời tệp (LCQ-02).
3. Chưa có ADR cho phụ thuộc dev của analyzer (LCQ-01).
4. Repo PHP (plugin `bizcity-*`) chưa có adapter; khi rollout ghi `BLOCKED` (LCQ-06).
