# `bizcity_verification_run@1` — Lượt kiểm chứng (Evidence Ledger)

<!-- [2026-12-07 Johnny Chu - Chu Hoàng Anh] VR-01 — chuẩn mới, trụ cột T7 (kiểm thử, bằng chứng). Nguồn: đặc tả BIZCITY-EL-001 v0.1-draft; quyết định ở open-silk ADR-0016 (chủ chốt Q-EL-1…4 ngày 2026-12-07: tên này, chuẩn gốc ở đây, open-silk giữ bản ghim cùng băm). -->

> **Phiên bản:** 0.1.0-draft · 2026-12-07 · **Trạng thái:** Bản nháp. Chưa repo nào áp dụng; open-silk hiện thực trước (ADR-0016 phase P1–P4).
> **Máy đọc:** [`schema/verification-run/verification-run.schema.json`](../../schema/verification-run/verification-run.schema.json) · vector [`schema/verification-run/vectors/verification-run.vectors.json`](../../schema/verification-run/vectors/verification-run.vectors.json) · bộ kiểm `node tools/verification-run-check.mjs`
> **Đứng cạnh:** [TESTING](BIZCITY-TESTING-v1.md) (T7) · [EVIDENCE](BIZCITY-EVIDENCE-v1.md). `bizcity_evidence@1` là bằng chứng **kiểm toán nghiệp vụ** (chuỗi băm `audit_logs`); chuẩn này là bằng chứng **kiểm chứng phần mềm** (một lượt test / đo / nghiệm thu). Hai thứ không lẫn nhau.

## 0. Một câu

Mỗi lần chạy lệnh kiểm thử, đo hiệu năng hay nghiệm thu chính thức để lại **một bản ghi bất biến**. Bản ghi nói rõ:
- chạy cái gì, trên bản mã nào, ở môi trường nào;
- kết quả ra sao, kể cả khi hỏng, bị bỏ qua, quá giờ hay dừng giữa chừng.

Trust Engine, Failure Ledger và gói phát hành trỏ tới bản ghi bằng `run_id`, không chép lại nội dung.

## 1. Phạm vi

- **Có:** hình bản ghi một lượt (manifest), trạng thái và ý nghĩa của chúng, luật bằng chứng, luật riêng tư cho phần được công bố.
- **Không:**
  - cách lưu trên đĩa (do bên hiện thực quyết, xem open-silk ADR-0016 D3);
  - runner;
  - service, CSDL hay telemetry;
  - cách tính điểm của Trust (giữ ở rubric hiện hành).

Báo cáo chuyên biệt (TAP / JUnit / JSON Vitest, `bizcity_conformance_report@1`, scoreboard của selfcheck) là **artifact** của lượt, được trỏ tới bằng đường dẫn và `sha256`. Chuẩn này không định nghĩa lại chúng.

## 2. Bản ghi

Hình đầy đủ ở schema. Các trường chính:

| Trường | Ý nghĩa |
|---|---|
| `schema`, `run_id` | `bizcity_verification_run@1`; `run_id` = `<yyyymmddThhmmssmmmZ>-<16 hex>` theo giờ bắt đầu UTC, không chứa đường dẫn |
| `repo`, `app_id`, `scope` | repo / app; `scope.mode` = `full` hoặc `partial` (+ tên, danh sách check, bộ lọc) |
| `kind`, `runner`, `runner_version` | `test · checker · trust · benchmark · conformance · smoke · acceptance · recovery` |
| `source` | commit đủ 40 ký tự, `dirty`, băm mã / lock / artifact, phiên bản lõi / app |
| `recipe` | lệnh đã lọc bí mật, băm cấu hình / test / fixture; `missing` = thứ chưa băm được (thay vì đoán) |
| `environment` | `local` hoặc `ci`, OS / arch / runtime / CSDL, profile, lớp máy không định danh, khối tải |
| `started_at`, `finished_at`, `duration_ms` | UTC; thời lượng đo bằng đồng hồ đơn điệu |
| `status`, `exit_code`, `reason` | trạng thái cuối, mã thoát nguyên gốc của runner, lý do có mã |
| `counts` | số ca theo một cấp (`case · file · suite · check`) — không cộng lẫn cấp |
| `metrics` | `key`, `value` (null = chưa biết, khác 0), `unit`, `direction`, `profile`, `sample_count`, `stats` |
| `artifacts` | đường dẫn tương đối trong thư mục lượt, `sha256`, kích thước, `visibility`, `availability` |
| `relations` | `parent_run_id`, `retry_of`, `comparison_run_id`, `supersedes`, mã FL, mã CLL |
| `provenance` | `machine · manual · imported`, công cụ ghi + phiên bản, tham chiếu lượt CI nếu có |

## 3. Luật

| Mã | Luật |
|---|---|
| R-VR-1 | Ghi mọi kết quả: hỏng, bỏ qua, quá giờ, dừng, lỗi công cụ, chạy lại. Không đổi chúng thành PASS. |
| R-VR-2 | Trường có thể chưa biết được phép vắng. Vắng nghĩa là **chưa biết**, không bao giờ suy thành 0 hay PASS. |
| R-VR-3 | `PASS` chỉ khi có đủ: `provenance.type = machine`, có `source.commit`, có `finished_at` và `duration_ms`, `exit_code = 0`, và (nếu có `counts`) `failed = 0`. Bằng chứng tay không bao giờ là PASS. |
| R-VR-4 | Mọi trạng thái khác `PASS` phải có `reason.code`. |
| R-VR-5 | Một lượt đã chốt là bất biến. Sửa sai bằng lượt mới có `supersedes`; chạy lại bằng lượt mới có `retry_of`. Lượt chạy lại đạt không xoá lượt hỏng trước. |
| R-VR-6 | `finished_at ≥ started_at`. |
| R-VR-7 | Nếu có `counts`: `passed + failed + skipped + todo + cancelled = total`. |
| R-VR-8 | `run_id` bắt đầu bằng giờ `started_at` (đến mili giây). |
| R-VR-9 | Chuỗi có thể công bố (`recipe.command`, `reason.message`, `scope.*`, `environment.*`) không chứa: DSN có mật khẩu, phép gán bí mật (`*TOKEN=`, `*SECRET=`, `*PASSWORD=`, `*API_KEY=`…), JWT, đường dẫn máy (Windows `X:\`, POSIX `/home/`, `/Users/`, `/root/`, `/tmp/`). |
| R-VR-10 | Quan hệ không trỏ chính lượt đó. |
| R-VR-11 | Đường dẫn artifact là đường dẫn tương đối trong thư mục lượt (không tuyệt đối, không `..`), và không trùng nhau. |

Thêm hai luật suy diễn, áp cho bên dùng bản ghi (cổng, bảng điểm):
- **Thoát 0 không đủ để PASS.** Bên ghi phải kiểm báo cáo đọc được, không có ca hỏng, và công cụ không tự báo "KHÔNG ĐẠT" trước khi ghi `PASS`.
- **Một lượt `partial` không thay kết quả của lượt `full`.** So sánh chỉ hợp lệ khi cùng `kind`, `scope` và `profile`; khác thì kết luận là "chưa so được", không nói tốt hơn hay kém hơn.

## 4. Kiểm

| Mã | Phép kiểm | Lệnh |
|---|---|---|
| SC-VR-1 | Mọi vector cho đúng kết quả **và** đúng luật bị vi phạm; mỗi đột biến tắt một luật của bộ kiểm phải bị vector bắt | `node tools/verification-run-check.mjs --self-test` |
| SC-VR-2 | Một manifest thật hợp lệ | `node tools/verification-run-check.mjs --file <manifest.json> [--json]` |

Vector viết dạng bản ghi gốc + JSON Merge Patch (RFC 7386). Mọi cài đặt khác (ví dụ `@bizcity/testing/evidence` của open-silk, giữ **bản ghim** schema + vector cùng băm) phải cho cùng kết quả trên cùng bộ vector.

## 5. Mức áp dụng

| Nấc | Điều kiện |
|---|---|
| 0 | Chưa ghi lượt nào theo chuẩn. Hiện là mọi repo. |
| 1 | Lệnh kiểm thử chính thức của repo tự ghi lượt, cả đạt lẫn không đạt; manifest qua SC-VR-2. |
| 2 | Cổng phát hành / triển khai đọc `run_id` và từ chối bằng chứng cũ, thiếu hoặc sai phạm vi. |
| 3 | Gói phát hành có chỉ mục lượt đã lọc và kiểm được băm. |

Chuẩn lên 1.0.0 khi ít nhất hai repo đạt nấc 1 bằng lượt chạy thật.
