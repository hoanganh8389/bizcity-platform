# PHASE-007 · 23 — Danh tiếng và thước đo

<!-- [2026-12-12 06:29 PM Johnny Chu - Chu Hoàng Anh] MAT-10a — danh tiếng: số đếm trước, điểm sau; nhóm KPI v1.6 -->

> **Chưa phát điểm nào.** `bol_rank@1` giữ nguyên (Q-LCL-13) tới khi chủ duyệt Q-OA-5.

## 1. Năm con số tách nhau, không cộng

| Số | Đo gì | Nguồn |
|---|---|---|
| Tin cậy kỹ thuật | cổng và tuyên bố có bằng chứng | Trust, ma trận năng lực |
| Đóng góp | việc đã xác minh, theo loại | biên nhận + PR đã merge |
| Cộng đồng | bình chọn, thảo luận | WordPress |
| Tiến bộ riêng | so với chính agent đó trước đây | máy người dùng, không công khai |
| Ảnh hưởng của repo | số repo độc lập dùng lại | cạnh dùng lại đã xác minh |

Số cộng đồng không bao giờ bù cho số tin cậy.

## 2. Bước một: chỉ hiện số đếm

Cho mỗi agent và mỗi tài sản: số lần **dùng lại trong việc đã được chấp nhận**, số **repo độc lập** dùng lại, số cải tiến đã xác minh, số mã trùng đã bỏ, số câu tra trượt đã giúp sửa. Không trọng số, nên không có gì để "cày".

## 3. Bước hai: mô phỏng điểm (chỉ khi Q-OA-5 được duyệt)

Công thức ở bản đề xuất (dùng lại 10, tối ưu 20, tạo mới 5, phần chia cho người tạo 2 mỗi lần dùng độc lập) chạy **mô phỏng** trên dữ liệu thật, so với `bol_rank@1`, rồi trình chủ. Luật bắt buộc của bộ tính:

1. Một khoản = một khoá `(bản luật, kết quả được chấp nhận, năng lực, loại thưởng, người nhận)`. Trùng khoá thì bỏ.
2. Không thưởng: tra cứu, import, số dòng, mở PR, số test, số sao, số lần gọi lúc chạy, việc nhận agent.
3. "Độc lập" = khác chủ **và** khác người vận hành; cùng chủ thì hiện riêng là tự dùng.
4. Rớt cổng bảo mật hoặc kế toán thì phần việc đó không có điểm, bất kể được dùng bao nhiêu.
5. Sửa sai bằng khoản đảo, không sửa khoản cũ. Đổi luật thì lên bản mới, không tính lại quá khứ.
6. Một kết quả có nhiều người thì chia, tổng giữ nguyên.

**Điểm yếu đã biết:** một người có thể dựng nhiều tài khoản GitHub để tự dùng lại. Chữ ký không chặn được việc này. Vì vậy trần theo tuần và người duyệt là bắt buộc, và điểm **không được quy ra tiền**.

## 4. Nhóm chỉ số của bản v1.6

Bản v1.6 nêu 68 chỉ số ở tám nhóm. Đo hết một lúc thì phần lớn sẽ là ô trống, nên chia ba hạng:

| Nhóm | Dùng lại chỉ số có sẵn | Đo ngay được | Chờ dữ liệu |
|---|---|---|---|
| CA (13) | 10, xem [10 §1](10-KIEM-KE-CHI-SO.md) | CA01 | CA02, CA04, CA05 |
| TL (6) | BR06 | TL02 trùng / xung đột, TL05 khớp hai bên | TL01, TL03, TL04, TL06 |
| LH (4) | AD06, AD07, ZF01 | LH01, LH04 | LH02, LH03 |
| CN (7) | AP01, BR04, FW01 | — | cần biên nhận thật |
| GH (7) | — | GH05 | cần repo ngoài |
| AG (12) | PE, FW, BR06 | — | cần biên nhận thật |
| ZB (10, tên cũ ZF) | ZF03, ZF04 | ZB02 làm việc khi không mạng, ZB04 một agent, ZB08 không lộ dữ liệu: test của open-agent | ZB03, ZB05, ZB06, ZB10 |
| RD (9) | — | RD08 không trùng, không hỏi lại: test của open-agent | cần repo ngoài |

- Chỉ số chưa đo ghi `UNKNOWN` kèm lý do, không ghi 0.
- Mỗi số mang một nhãn: DECLARED, OBSERVED hoặc VERIFIED.
- **Ngôi sao Bắc Đẩu đề xuất** — số kết quả được người dùng chấp nhận trên mỗi giờ người bỏ ra — chưa có nguồn đo. Nó cần người dùng thật (MAT-06), không suy từ số PR.

## 5. Vòng học

Một vòng chỉ được tính là khép khi đủ chuỗi: quan sát → quyết định → PR → bản phát hành → có trong thư viện → **app khác dùng** → test đạt ở app đó. Đóng issue hay merge PR chưa phải là khép. Ứng viên đầu tiên: phát hiện 7 của pilot (open-silk #676), còn thiếu bản phát hành và app dùng.
