# PHASE-007 · 11 — Kết quả đợt thử biên nhận tra cứu

<!-- [2026-12-13 01:27 AM Johnny Chu - Chu Hoàng Anh] MAT-07b — báo cáo đợt thử -->

> PR gộp từ 2026-12-12 09:46:42Z tới lúc đo, ở open-silk và open-ketoan. Chế độ chỉ nhắc, không chặn. Dữ liệu: [pilot/](pilot/). Dựng lại: `node tools/pr-cohort.mjs report pilot/*.json`.

| Repo | Nhóm | PR | Đủ điều kiện | Chưa rõ | Không áp dụng | Thiếu trường | Để trống | Không áp dụng (tự ghi) | Tự khai | Chạy lại được | Độ phủ tra cứu (CA01) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| open-silk | chủ | 9 | 1 | 3 | 5 | 0 | 1 | 0 | 0 | 0 | 0 / 1 |
| open-ketoan | chủ | 42 | 0 | 6 | 36 | 0 | 0 | 0 | 0 | 0 | UNKNOWN (không có PR đủ điều kiện) |
| open-ketoan | người đóng góp | 14 | 4 | 1 | 9 | 2 | 2 | 0 | 0 | 0 | 0 / 4 |

## Đọc bảng

- **5 PR đủ điều kiện, 0 PR có biên nhận chạy lại được.** open-silk 1 (để trống), open-ketoan của người đóng góp 4 (2 thiếu trường, 2 để trống).
- Lời nhắc trong mẫu PR và AGENTS **chưa đủ** để người làm ghi biên nhận.

## Giới hạn

- Cửa sổ chưa tới một ngày; mẫu đủ điều kiện quá nhỏ để nói về xu hướng.
- Thiếu biên nhận **không** có nghĩa là người làm không tra.
- Không xếp hạng, không nêu tên.

## Đề xuất (chờ chủ)

1. **Không** nâng thành bắt buộc (MAT-07e) với số này.
2. Để máy tự điền: `pr-cohort branch` in sẵn dòng biên nhận cho câu tra người làm gõ, thay vì chỉ nhắc.
3. Đo lại sau hai tuần.
