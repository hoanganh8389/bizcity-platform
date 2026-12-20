# PHASE-003 · 50 — Failure Ledger trong One Silk và Store Day

<!-- [2026-12-20 09:55 PM Johnny Chu - Chu Hoàng Anh] PHASE-003 FL-SILK — mapping bàn giao 2026-12-20 vào phase và backlog đang có -->

Chốt của chủ (2026-12-20): Failure Ledger là bộ nhớ kinh nghiệm trọng yếu của One Silk, đo tăng trưởng hằng ngày ngang Business Silk và Trust Silk. Luật liên kết: [Silk Thread §1b](../../standard/BIZCITY-SILK-THREAD-v1.md). Không framework mới, không loại Silk thứ ba, không kho mới.

## Việc và nơi nhận

| # | Việc | Lõi hay app | Phase / backlog | Trạng thái 2026-12-20 |
|---|---|---|---|---|
| 1 | Sổ lỗi nhận test / spec TypeScript | open-silk | PHASE-003 FL-03 | PR mã, chờ merge |
| 2 | Liên kết sợi ↔ bài học, tra ngược | bizcity-platform | PHASE-003 FL-04, PHASE-009 | PR này: lệnh `silk failures` + chuẩn §1b; chưa sợi nào ghi liên kết |
| 3 | Tăng trưởng hằng ngày + lịch sử | open-silk | PHASE-003 §17.3 (FW01–04) | PR mã; chưa lên lịch chạy tự động |
| 4 | Biên nhận xuyên repo | open-silk | PHASE-003 FL-03, Evidence Ledger (ADR-0016) | PR mã; chưa có lượt thật giữa hai repo sản phẩm |
| 5–6 | Store Day, hội tụ đối soát / conformance / việc | open-ketoan | BL-02, 03, 05, 07, 08, 18; PHASE-048 S048-21 / 23 | tài liệu mapping ở open-ketoan; chưa có mã |
| 7a | D7 / D8 công nợ hai chiều | open-ketoan | BL-02 (lane 3) | phần đọc đã merge |
| 7b | D10 một lần thu, một hiệu ứng | open-ketoan | BL-03 (lane 1) | chờ chữ chốt thiết kế (chạm cửa nạp) |
| 7c | H4 không tự duyệt | open-silk → open-ketoan | BL-04 (lane 4) | lõi L1-03 đã merge, chưa phát hành (L1-16); app cần L1-17 và PHASE-028 P4 |

## Còn thiếu, ghi rõ

- Mã ca (case ID) chưa đối chiếu: biên nhận tính theo tệp test.
- Biên nhận cũ đi khi **tệp test** đổi; tệp nguồn đổi chưa làm cũ biên nhận của sổ lỗi (mức trưởng thành Silk, §7d của chuẩn, có kiểm).
- Độ phủ liên kết đang là 0; chỉ tăng khi người sửa lỗi ghi vào sợi.
- Truyền thừa: `not_measured`.
