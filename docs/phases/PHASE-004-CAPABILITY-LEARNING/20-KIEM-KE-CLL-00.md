# CLL-00 — Kiểm kê trước khi dựng Capability Learning Ledger (chỉ đọc)

<!-- [2026-12-06 07:50 PM Johnny Chu - Chu Hoàng Anh] CLL-00 — báo cáo kiểm kê: cái đang có, khoảng trống, chỗ trùng tên, quyết định Q-CLL-1…4. -->

**Ngày:** 2026-12-06 · **Phạm vi:** CLL-00 của `BIZCITY-CLL-IMPLEMENTATION-SPEC.md` v0.1 · **Loại:** đọc tĩnh `origin/main` của năm repo, không chạy bộ kiểm, không sửa repo khác.
**Người đọc:** chủ dự án / Architecture Lead, để chốt Q-CLL-1…4 và giao CLL-01…04.

## 0. Kết luận ngắn

- Khoảng 70 % thứ CLL cần **đã có**, rải ở Core First, chuẩn tái sử dụng năng lực, Lean Dual Trust (Core Admission, biên nhận work item), Failure Ledger và danh mục 59 chỉ số. Việc của CLL là **nối** bằng một phân loại, một vòng đời và một bộ kiểm — không dựng hệ mới.
- Chồng lấn lớn nhất: biên nhận work item (LDT §6.3, chỗ đặt đã chốt §16.2.2, công cụ chưa có) và observation của CLL ⇒ Q-CLL-2.
- Bước ② "phát hiện" của Core First **chưa có công cụ**: `tools/ung-vien-loi.mjs` chưa từng có trong lịch sử open-silk; S005-BX-1 / BX-2 vẫn ☐.
- Bốn chỗ trùng tên / ký hiệu phải tránh trước khi viết chuẩn (§4).

## 1. HEAD đã đọc

| Repo | `origin/main` | Ghi chú |
|---|---|---|
| bizcity-platform | `6cf402b` | sau #84 (FL-07) |
| open-silk (= open-core, cùng remote) | `2aca3b6` | |
| open-ketoan | `85854c5f` | |
| open-cake | `89cf459` | |
| open-kiot | `4345fee` | repo `hoanganh8389/open-kiot`; **không** nhầm với `bizcity-open-kiot` (bản PHP cũ, `db0b7c2`, 2026-11-17) |

CI: không dùng làm bằng chứng (Actions khoá billing, như PHASE-003 §2).

## 2. Cái đang có ↔ phần CLL cần

| Phần CLL | Đang có | Mức | Ghi chú |
|---|---|---|---|
| Vòng app → phát hiện → rút → dùng lại; A / B / C | [CORE-FIRST](../../standard/BIZCITY-CORE-FIRST-v1.md) 1.0.0, [khối AGENTS](../../../templates/loi-truoc/AGENTS-khoi.md), [mẫu PR](../../../templates/loi-truoc/pull_request_template.md), SC-STD-4 (cảnh báo) | chấp nhận | khối còn ghi `open-core`, dẫn hai công cụ chưa có |
| Tra trước khi viết | [CHUAN-TAI-SU-DUNG-NANG-LUC](../../canon/CHUAN-TAI-SU-DUNG-NANG-LUC.md): bậc 0–6, R-REUSE-1 ("đã tra bậc 0–3, không dùng được vì …") | 1.0.0-draft | R-REUSE-1 ≈ "discovery evidence" của CLL |
| Core Admission | [LDT](../../canon/LEAN-DUAL-TRUST-CANON.md) §3.1 bảy câu, §6.4 PASS / BLOCK / REVIEW / EXPERIMENTAL, §16.2.1 (bất biến không cần đủ hai app) | canon | đặc tả CLL §6 gần trùng ⇒ dẫn lại, không viết bản thứ hai |
| Bản ghi theo việc | LDT §6.3 biên nhận (`reused_assets`, `core_admission_decisions`, `new_reusable_assets`); §16.2.2: JSON cạnh PR | đã chốt, chưa có schema / công cụ | ⇒ Q-CLL-2 |
| Vòng đời học, lịch sử, riêng tư | [FL canon](../../canon/FAILURE-LEDGER-CANON.md) FL-01…12, `learning_state`; [PHASE-003](../PHASE-003-FAILURE-LEDGER/README.md); khối `bizcity:failure-ledger@1`; skill `failure-ledger`; open-silk `kiem-loi-da-gap --tra`, id `open-silk:L-xxx` + alias | adopted | khuôn mẫu cho CLL: chỉ mục là bản sinh, `LOCAL`, không tự nâng `verified` |
| Nguồn tra năng lực | open-silk `packages/platform/src/core/registry-index.ts` (facade chỉ đọc, `core.meta.registry`, snapshot + digest); open-ketoan `docs/standard/bizcity-standard.json`, `REUSE-MAP.md` | có | không dựng registry thứ hai |
| Khuôn công cụ | `tools/lib/json-schema.mjs`, `--self-test` + `tools/fixtures/*`, `schema/*/vectors`, `bizcity_conformance_report@1`, `no-chuan.mjs` (nợ), `bang-viec.mjs` | có | `capability-check.mjs` theo khuôn `failure-check.mjs` |
| Câu hỏi trước khi viết | `docs/standard/cau-hoi-nguoc.json` + `failure-check --questions` | có | có thể thêm luồng "năng lực" thay checklist riêng |
| Chỉ số | [danh mục 59 chỉ số](../../standard/metrics/opensilk-agent-adoption.json), [bản đồ LDT](../../standard/metrics/LEAN-DUAL-TRUST-SCOREBOARD-MAP.md) | có danh mục, mọi `baseline: null` | chỉ số mới vào danh mục cần ADR |

### 2.1. Chỉ số của đặc tả §10 ↔ danh mục đang có

| Đặc tả | Đang có | Khác biệt |
|---|---|---|
| Core Duplication Rate | PE08 (gate, đếm) | PE08 là số đếm, không phải tỉ lệ |
| Cross-App Reuse Rate | BR04, FW04 | |
| Learning Conversion Rate | FW01 | FW01 đang là của FL ⇒ báo cohort CLL riêng |
| Time to Reuse | FW02 | |
| Repeated Known Problem Rate | FW03 (chỉ lỗi) | |
| Capability Discovery Coverage | gần ZF01 | |
| Extension Success Rate | LDT-K08 (đề xuất) | |
| Core Footprint | LDT-K09, K10 (đề xuất) | |
| Core Change Rate, Duplicate Cleanup | **chưa có** | cần ADR |

## 3. Khoảng trống và chỗ lệch

1. **Công cụ phát hiện chưa có.** `tools/ung-vien-loi.mjs`: `git log --all` của open-silk không có lần nào chạm đường dẫn này; `bizcity doctor --tim` chỉ có trong tài liệu. open-silk PHASE-005 CHECKLIST: S005-BX-1 ☐, S005-BX-2 ☐; `docs/FOUNDATION.md` FND-01 "công cụ dò chưa". Khối AGENTS phát cho mọi repo đang dẫn tới cả hai.
2. **Luật lệch:** Core First đường A và bậc 5 của chuẩn tái sử dụng đòi "≥ 2 app"; LDT §3.1 + §16.2.1 nhận bất biến dù một app phát hiện ⇒ Q-CLL-4.
3. **Biên nhận work item chưa có schema / công cụ** (nợ LDT §16.2.2) ⇒ gộp vào CLL-02 / CLL-04.
4. **Đã có, đúng như đặc tả:** khối `bizcity:loi-truoc@1` có ở open-ketoan, open-cake, open-kiot, open-silk; ô "Lõi hay app?" có trong mẫu PR của cả bốn (open-ketoan dùng `.github/PULL_REQUEST_TEMPLATE.md`, SC-STD-4 đã nhận tên này).
5. `docs/phases/README.md` chưa liệt kê PHASE-003 ⇒ thêm cùng PR này.

## 4. Trùng tên / ký hiệu

| Đặc tả đề xuất | Trùng với | Chốt (Q-CLL-3) |
|---|---|---|
| C01–C08 (phân loại) | mức C0–C3 của SPINE | `CAP-1…CAP-8` (đã dò: không repo nào dùng `CAP-<số>` đứng riêng; open-cake có `KN-CAP-*`, khác tiền tố) |
| L0–L6 (mức trưởng thành) | mã bài học `L-NNN` của LOI-DA-GAP | bỏ thang riêng, dùng thứ tự `status` |
| (thay thế M0–M6) | mức M1–M5 của `kiem-loi-da-gap --bao-cao` | không dùng |
| CLL-00…08 (gói) và CLL-0001 (ca) | lẫn nhau | gói `CLL-NN`; ca khuôn khác (vd `cll:0001`), chốt ở CLL-01 |

## 5. Bước kế tiếp

CLL-01 (chuẩn 0.1 nháp + Core First 1.1) là một PR riêng vào repo này; CLL-02…04 theo sau. Không mở việc ở open-silk / repo app cho tới khi chuẩn có trên `main` (R-FLOW-7 của repo app).
