# `bizcity_adoption_scoreboard@1` — Bảng chỉ số áp dụng (đo, công bố, không số giả)

<!-- [2026-12-05 02:58 PM Johnny Chu - Chu Hoàng Anh] SCOREBOARD-0.1 — chủ giao 2026-12-05 (chiến lược Agent-Centric §7, §10.1.3): chuẩn đo cho bảng chỉ số công khai của OpenSilk; danh mục 59 chỉ số máy đọc + quy tắc trạng thái + bộ kiểm. -->

> **Phiên bản:** 0.1.0-draft · 2026-12-05 · **Trạng thái:** Nháp — chờ chủ dự án duyệt · **Trụ cột:** T5 (quan sát, vòng phản hồi) / T1 (manifest)
> **Đứng dưới:** [chiến lược Agent-Centric](../strategy/BIZCITY-AGENT-CENTRIC-STRATEGY.md) §6–§7 · **Danh mục:** [`metrics/opensilk-agent-adoption.json`](metrics/opensilk-agent-adoption.json) · **Bộ kiểm:** `tools/scoreboard-check.mjs`
> **Hiện thực công khai:** opensilk-growth `registry/scoreboard-actuals.json` → `reports/scoreboard.md` + khối README `scoreboard`

## 0. Một câu

**Một chỉ số chỉ được ghi là đạt khi có số đo, cỡ mẫu và bằng chứng; mọi thứ khác là `unknown` — và bảng công khai cho thấy đúng như vậy.**

## 1. Danh mục (catalog)

Tệp JSON, mỗi chỉ số một dòng: `id`, `group` (ZF · PE · AD · BR · FW · TR · OP · AP), `name`, `unit`, `kind` (`target` | `observe`), `comparison` (`<=` · `>=` · `==`), `targets` (D30 · D90 · D180 · D365), `baseline` (`null` cho tới khi đo), `evidence_source`, `owner_role`, `mandatory_gate`, `north_star` (nếu có).

- Mục tiêu là **mục tiêu R&D đề xuất**, không phải số thực tế, không phải SLA khách hàng.
- Đổi mục tiêu = tăng `metric_schema_version` + ADR; **không sửa hồi tố** để làm đẹp báo cáo.
- D0 là ngày bắt đầu sau khi ADR được thống nhất, không mặc định là ngày viết tài liệu. Baseline đo D0–D14.

## 2. Số đo (actuals)

Mỗi dòng: `metric_id`, `metric_schema_version`, `checkpoint`, `scope`, `cohort` (nếu có), `measured_at`, `sample_count` (n), `value`, `unit`, `numerator` / `denominator` (chỉ số tỷ lệ), `p50` / `p95` (chỉ số thời gian, khi n đủ), `baseline_ref`, `evidence_ref`, `status`, `owner_role`, `next_action`, `note`.

## 3. Trạng thái

| Trạng thái | Khi nào | Bộ kiểm đòi |
|---|---|---|
| `unknown` | chưa đo, thiếu mẫu, thiếu bằng chứng, hoặc đo chưa đúng giao thức | — (được phép ghi giá trị quan sát kèm `note`, không được tính là đạt) |
| `pass` | đạt mục tiêu của mốc | `value`, `sample_count > 0`, `evidence_ref`, `measured_at`; giá trị **thật sự** thoả mục tiêu |
| `miss` | không đạt | như `pass`, và giá trị **không** thoả mục tiêu |
| `blocked` | thiếu điều kiện / cổng trước | `next_action` |
| `observe` | chỉ số không có mục tiêu (vd AD04) | chỉ dùng cho `kind = observe` |

| Mã | Luật |
|---|---|
| R-SB-1 | Không số giả: `pass` / `miss` thiếu bất kỳ trường bắt buộc nào ⇒ bộ kiểm báo lỗi |
| R-SB-2 | Không tính 100 % từ mẫu số 0: chỉ số `percent` có `denominator = 0` không được `pass` |
| R-SB-3 | Cổng bắt buộc (`mandatory_gate`) là **fail-closed**: thiếu test / bằng chứng = chặn; không có trường miễn trừ (waiver) cho lỗi critical về bảo mật, bất biến, đơn vị, phê duyệt |
| R-SB-4 | Điểm tổng (trung bình có trọng số) **không** cấp quyền deploy; cổng bắt buộc hiển thị riêng |
| R-SB-5 | Chỉ số thời gian công bố p50 / p95 khi đủ mẫu; tỷ lệ luôn kèm tử số / mẫu số; chi phí kèm đơn vị và ngày bảng giá; tách hồ sơ máy (OS, cold / warm) |
| R-SB-6 | Lần chạy thất bại / hết giờ nằm trong mẫu số; không loại lần lỗi để làm đẹp số |
| R-SB-7 | Không đưa bí mật, PII, prompt thô, mã riêng lên bảng công khai; bằng chứng riêng giữ cục bộ, chỉ xuất số tổng hợp khi chủ sở hữu đồng ý |
| R-SB-8 | Không trộn bốn mức adoption (L1 gọi rõ · L2 đã cài skill · L3 tìm được · L4 nhận biết sẵn) trong một con số |

## 4. Bảng công khai

Bảng công khai render từ danh mục + actuals, không viết tay. Mỗi nhóm hiện số chỉ số `pass` / `miss` / `unknown` / `blocked`; cổng bắt buộc hiện riêng. Dòng `unknown` vẫn xuất hiện — thiếu dữ liệu là thông tin, không phải thứ cần giấu.

## 5. Câu hỏi mở

- **Q-SB-1** — Công thức, mẫu số, nhịp đo chi tiết từng chỉ số: tệp YAML đi kèm bản chiến lược không có trong bộ nhận được; bổ sung ở bản 0.2.0.
- **Q-SB-2** — Người phụ trách thật cho từng `owner_role` (chiến lược §7.3).
- **Q-SB-3** — Hồ sơ máy chuẩn để đo (Linux tham chiếu? Windows dev?) — chiến lược §8 D0–D14.

## Lịch sử

- **0.1.0-draft (2026-12-05):** <!-- [2026-12-05 02:58 PM Johnny Chu - Chu Hoàng Anh] SCOREBOARD-0.1 --> bản đầu — danh mục 59 chỉ số từ chiến lược §7.4, năm trạng thái, tám luật R-SB-1…8, bộ kiểm `tools/scoreboard-check.mjs`.
