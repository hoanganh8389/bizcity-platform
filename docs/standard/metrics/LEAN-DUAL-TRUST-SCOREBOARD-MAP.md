# Bản đồ chỉ số Lean Dual Trust và thẻ chấm review core

<!-- [2026-12-05 05:57 PM Johnny Chu - Chu Hoàng Anh] CANON-LDT — chủ giao 2026-12-05: "scoreboard chấm review core và định hướng"; ánh xạ LDT-K01..K23, North Star Failure Ledger, chỉ số Dual Trust UI sang danh mục đang có; thẻ chấm một thay đổi core. -->

> **Phiên bản:** 0.1.0-draft · 2026-12-05 · **Trạng thái:** Nháp, chờ chủ duyệt.
> **Nguồn:** [Lean Dual Trust §8](../../canon/LEAN-DUAL-TRUST-CANON.md) · [Failure Ledger §12](../../canon/FAILURE-LEDGER-CANON.md) · [Dual Trust UI §9](../../canon/DUAL-TRUST-UI-STANDARD.md) · danh mục máy đọc [`opensilk-agent-adoption.json`](opensilk-agent-adoption.json) · quy tắc đo [`bizcity_adoption_scoreboard@1`](../BIZCITY-ADOPTION-SCOREBOARD-v1.md).

## 0. Một câu

Ba tài liệu canon đề xuất chỉ số mới. Bảng này **ánh xạ trước** sang 59 chỉ số đã có (§8 của LDT: "map với ID canonical hiện tại trước khi tạo mới"). Chỉ số chưa có tương ứng được ghi *đề xuất*, và **chưa** vào danh mục máy đọc cho tới khi có ADR. Mọi baseline đều `unknown` / `not_measured`; mục tiêu không phải kết quả.

## 1. LDT-K01..K23

| LDT | KPI | Ánh xạ | Loại | Ghi chú |
|---|---|---|---|---|
| K01 | Core duplication | **PE08** | Gate | đã có số đo phạm vi hẹp: 0 trên hai khuôn mẫu open-silk |
| K02 | Unused direct production deps | đề xuất mới | Lean | |
| K03 | Mandatory modules ngoài dependency closure | đề xuất mới | Lean | |
| K04 | Cold-start Accounting Kernel → ready + smoke | đề xuất mới | Efficiency | công cụ đo có sẵn: open-silk `tools/do-slo-dx.mjs` (chưa có khuôn kế toán) |
| K05 | Time to First Dual Trust App | **ZF03** (một phần) | Efficiency | ZF03 đang đo app mẫu không kế toán; biến thể Dual Trust cần khuôn có kernel |
| K06 | Time to Trusted Setup | đề xuất mới | Efficiency | |
| K07 | Token reduction | **PE01** | Efficiency | SilkBench, chưa chạy |
| K08 | Extension-only rate | đề xuất mới (gần PE07) | Lean | |
| K09 | Runtime footprint | đề xuất mới | Lean | |
| K10 | Core surface | đề xuất mới | Lean | |
| K11 | Agent context footprint | đề xuất mới (gần ZF02) | Lean | |
| K12 | Critical technical tests | **TR02**, **TR03** | Hard gate | |
| K13 | Critical financial invariant + golden tests | **TR01** | Hard gate | |
| K14 | Posting bypass / duplicate / unauthorized | **TR10** (một phần) | Hard gate | thêm ca ghi trùng khi retry |
| K15 | Document-to-ledger traceability | đề xuất mới (gần TR04) | Hard gate | |
| K16 | Upgrade continuity | **TR06**, **TR04** | Hard gate | |
| K17 | Agent retrieval Top-5 | **AD06** | Adoption | |
| K18 | Configured invocation / false invocation | **AD09** / **AD10** | Adoption | |
| K19 | Organic selection | **AD11** | Adoption | |
| K20 | Unsupported official financial claims | đề xuất mới | Hard gate (phạm vi verified) | |
| K21 | Trusted Financial Task Rate | đề xuất mới (gần PE05) | Outcome | |
| K22 | Confirmed Error-to-Asset Rate | **FW01** | Flywheel | báo riêng *new asset conversion* (FL §12) |
| K23 | Repeat adoption | **AP01** | Outcome | |

**Tổng:** 13 / 23 ánh xạ được, gồm cả ánh xạ một phần; 10 đề xuất mới.

## 2. Failure Ledger và Dual Trust UI

| Nguồn | Chỉ số | Ánh xạ |
|---|---|---|
| FL North Star 1 | Verified Learning Conversion Rate | **FW01** |
| FL North Star 2 | Known Failure Recurrence Rate | **FW03** |
| FL North Star 3 | Time to Verified Learning | **FW02** |
| DTUI §9 | False Verified State | đề xuất mới, **gate** (0 trên bộ test) |
| DTUI §9 | Cross-tenant Evidence Leakage | **TR03** |
| DTUI §9 | Unauthorized Commit / Preview Mutation | **TR10** |
| DTUI §9 | Core Duplication | **PE08** |
| DTUI §9 | Failed Critical Gate Visibility, Applicability Accuracy, Numeric Consistency | đề xuất mới, gate |
| DTUI §9 | Trust Entry Coverage, Shared View Reuse, Evidence Drill-down, Time to Evidence, Page Load Overhead, UI Token Cost, Trust Comprehension | đề xuất mới |
| DTUI §9 | Setup Time | **ZF03** |

## 3. Thẻ chấm một thay đổi core (core review scorecard)

Dùng khi một PR sửa kernel / platform / `packages/*` / hợp đồng của OpenSilk hoặc open-ketoan. Thẻ chấm không cho điểm trung bình. Mỗi luật một kết quả `pass` / `fail` / `not_applicable` / `not_measured`, kèm bằng chứng (LDT §6.3). `not_measured` không phải `pass`.

| Luật | Câu hỏi chấm | Bằng chứng tối thiểu | Trục rà soát open-ketoan (RULE-REVIEW §7) |
|---|---|---|---|
| LDT-01 | Năng lực này đã có ở lõi / SDK / module / hợp đồng khác chưa? Có chép lõi vào repo app không? | kết quả tìm (đường dẫn), PE08 | T11 Core gọn, T2 ranh giới Kernel |
| LDT-02 | Trả lời đủ 7 câu core admission (LDT §3.1)? Có phương án extension nhẹ hơn không? | ADR / quyết định có 7 câu | T2, T11 |
| LDT-03 | Nghiệp vụ ngành có lọt vào kernel không? | diff không có điều kiện theo ngành trong kernel | T2 |
| LDT-04 | Gọi được qua API / MCP với cùng enforcement như UI? | test hợp đồng / headless | T3 hợp đồng |
| LDT-05 | Có buộc khởi chạy thêm module / service không cần? | danh sách phụ thuộc, profile | T7 hiệu năng |
| LDT-06 | Đổi hợp đồng có phiên bản, migration, tương thích ngược? | migration dry-run, ghi chú phát hành | T3, T6 CSDL |
| LDT-07 | Giữ bất biến, quyền, idempotency, bằng chứng? | test âm, selfcheck, đối chiếu sổ | T1 sự thật kế toán, T4 bảo mật, T5 kiểm đầu vào |

**Kết luận (LDT §6.4):**
- `BLOCK` khi LDT-07 `fail`, hoặc khi LDT-01 `fail` chưa có người nhận xử lý.
- `REVIEW` khi đổi kernel / chính sách kế toán / hợp đồng phá vỡ.
- `PASS` khi mọi cổng áp dụng đạt và đủ phê duyệt.
- Luật cổng của open-ketoan vẫn đứng: T1 / T2 / T4 / T5 = 0 ⇒ KHÔNG ĐẠT.

## 4. Chưa làm

- Chỉ số "đề xuất mới" chưa có định nghĩa máy đọc, chưa có nguồn bằng chứng.
- Thẻ chấm chưa có công cụ kiểm; hiện chấm tay trong mô tả PR.
- Tệp `failure-ledger-scoreboard.yaml` được Failure Ledger nhắc tới không có trong bộ tài liệu nhận được.
