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
| FL-00 | bizcity-platform | audit SHA / CI / khoảng trống, adopt Canon, sửa tham chiếu thẻ điểm | chủ duyệt | ✔ PR này |
| FL-01 | open-silk | adapter `--json` sạch (G11), id `open-silk:L-xxx` + alias, chỉ mục sinh tất định, `legacy_lifecycle` giữ nguyên | round-trip, dựng lại cùng kết quả, mã cũ giữ | chưa giữ chỗ |
| FL-02 | open-silk | tách *đã khai* khỏi *đã chạy*: biên nhận (đường dẫn đầy đủ + run id + commit), sửa suy VERIFIED, nợ học | ca âm: thiếu / cũ / trùng tên / test không chạm lỗi ⇒ không VERIFIED | chưa giữ chỗ |
| FL-03 | platform + open-silk (UAR) | tra trước khi lập kế hoạch việc rủi ro, biên nhận việc; offline = degraded, không giả đạt | cổng cứng không được miễn | chưa |
| FL-04 | open-ketoan | một golden tài chính + một reuse độc lập (retry sau commit mất ACK) | chuyên gia kế toán duyệt oracle | chưa |
| FL-05 | platform + open-silk | FW01–04 / LDT-K22 D0 (`not_measured` nếu thiếu mẫu số), tái diễn, thu hồi | báo cáo có tử/mẫu số | chưa |
| FL-06 | open-setup / cộng đồng | preflight, agent eval | chỉ sau FL-01..05 | chưa |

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
