# PHASE-003 — Failure Ledger: vòng học tự tiến hoá trên công cụ sẵn có

<!-- [2026-12-06 01:57 PM Johnny Chu - Chu Hoàng Anh] FL-00 — phase xuyên repo thứ ba: chủ duyệt triển khai Failure Ledger (2026-12-06) -->

> **Áp dụng cho:** bizcity-platform (Canon, chỉ mục, thẻ điểm) · open-silk (sổ `LOI-DA-GAP`, `kiem-loi-da-gap`, UAR) · open-ketoan (RULE-REVIEW, golden tài chính) · open-setup (preflight, về sau)
> **Trạng thái:** ◐ — Canon [FAILURE-LEDGER-CANON](../../canon/FAILURE-LEDGER-CANON.md) `adopted` (chủ duyệt 2026-12-06); FL-00 xong ([20-KIEM-KE-FL-00](20-KIEM-KE-FL-00.md)); FL-01/02 chờ giữ chỗ việc ở open-silk.
> **Nguồn yêu cầu:** `FAILURE-LEDGER-IMPLEMENTATION-REQUIREMENTS.md` v0.1 (đề xuất của chủ, 2026-12-06). Mã FL-Rxx / FL-ATxx là đề xuất, không thay mã Canon FL-01..12, LDT-01..07.

## 0. Một câu

**Sửa một lần, kiểm một lần, dùng lại nhiều lần, kiểm lại liên tục** — trên Markdown/Git và công cụ đã có; không thêm dịch vụ, gói, bảng, kho bằng chứng mới.

## 1. Việc theo repo (theo cổng thoát, không hẹn thời lượng)

| Gói | Repo chủ trì | Việc | Cổng thoát | Trạng thái |
|---|---|---|---|---|
| FL-00 | bizcity-platform | audit SHA / CI / khoảng trống, adopt Canon, sửa tham chiếu thẻ điểm | chủ duyệt | ✔ #78 |
| FL-01 | open-silk | id `open-silk:L-xxx` + alias, `--json` sạch, `legacyLifecycle` giữ nguyên | round-trip, dựng lại cùng kết quả, mã cũ giữ | ✔ open-silk #392 |
| FL-02 | open-silk | tách *đã khai* khỏi *đã chạy*: biên nhận từ `trust-evidence.json` có sẵn, `learningState`, đối chứng đỏ/xanh (`controlProof`) | ca âm: thiếu / cũ / trùng tên / test không chạm lỗi ⇒ không verified | ✔ open-silk #393, #394 (L-82 red-green) |
| FL-03 | open-silk (lõi tra cứu) | `--tra`: tra trước khi làm, mảnh `failure_ledger` của biên nhận việc, chặn việc rủi ro không miễn được | không-có-kết quả ≠ an toàn; stale / unavailable chặn việc rủi ro; chữ sổ không tin cậy | ◐ open-silk #400 (chưa gắn runner / UAR start) |
| FL-04 | **nghiệp vụ** (open-ketoan) | ca tài chính + oracle kế toán | chuyên gia kế toán duyệt oracle | giao lane nghiệp vụ — lõi đã có test tổng hợp open-ketoan #961, **không** làm thêm ở lõi |
| FL-05 | open-silk | D0: FW01–04 / LDT-K22 / nợ học, `not_measured` khi thiếu mẫu số | báo cáo có tử / mẫu số | ✔ open-silk #397 (baseline: tất cả `not_measured`) |
| FL-07 | bizcity-platform (lõi) | hợp đồng One Learning Loop `learning_loop@1`: bảy đoạn LL1–LL7 (Silk Thread §1c), bộ ghép `silk.mjs loop` chỉ nối con trỏ; Open BA đọc, đổi nhãn scoreboard | bản ghi của L-228 … L-233, L-242 tính ra LL3, đoạn trên mang mã chặn của framework chủ | ◐ chủ duyệt hướng 2026-12-24 ([60-HOP-DONG-VONG-HOC](60-HOP-DONG-VONG-HOC.md)); bộ ghép `silk.mjs loop` có, đo thật LL3 = 6 / 11 (L-233 STALE); còn: Open BA đọc `loop --json`, open-silk cột "Nối Silk" tính ra <!-- [2026-12-24 08:49 PM Johnny Chu - Chu Hoàng Anh] EXP-LOOP FL-07 — chủ duyệt Q-LL-1…4 --> |
| FL-06 | bizcity-platform (lõi) | khối AGENTS dùng chung `bizcity:failure-ledger@1`, skill `failure-ledger`, bộ eval cho người chấm | rà soát footprint + riêng tư; không package / service mới | ◐ PR này (preflight thiết lập thuộc open-setup — chưa làm) |

> **Nguyên tắc phân vai (chủ chốt 2026-12-06):** nghiệp vụ làm ca nghiệp vụ (FL-04 và các golden tài chính); nhóm Lõi làm cơ chế lõi — tra cứu, biên nhận, đối chứng, thẻ điểm, khối chỉ dẫn cho agent. Lõi không tự đặt oracle kế toán, nghiệp vụ không vá cơ chế lõi.

## 2. Ràng buộc đã chốt

- Sổ Markdown + nguồn nghiệp vụ hiện hành là canonical; chỉ mục là bản **sinh**, không nhập tay lần hai.
- CI đang UNKNOWN (Actions khoá billing): bằng chứng chạy máy ghi nhãn `LOCAL`; **không** ghi `verified` theo CI cho tới khi mở khoá hoặc chủ chấp nhận LOCAL cho FL-02.
- Không ghi "đạt" cho chỉ số nếu không có số đo (R-ECP-SCORE): D0 = `not_measured`.
- Không tự gắn nhãn VERIFIED từ regex; không bịa nguyên nhân gốc (L-160: `hypothesis`, phạm vi Windows).
- Sửa lõi chỉ qua open-core / core admission; sửa app chỉ ở lane của app.

## 3. Việc còn chờ chủ

1. Lane nhận FL-01/02 ở open-silk (6 dòng CLAIMS đang mở cùng sửa `docs/LOI-DA-GAP.md`).
2. Ca nghiệp vụ open-ketoan cho MVP 2 (ứng viên W-6, W-1).
3. Mở khoá Actions, hoặc chấp nhận LOCAL.
