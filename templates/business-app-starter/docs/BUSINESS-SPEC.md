# Mô tả nghiệp vụ — <tên app>

<!-- [2026-12-11 09:35 PM Johnny Chu - Chu Hoàng Anh] BAS-02 — mẫu tài liệu Business App Starter cho repo nghiệp vụ -->

> **Ai điền:** người làm nghiệp vụ. Viết bằng lời thường, **bằng ví dụ có số**. Không cần biết lập trình. Chỗ chưa biết: ghi "chưa rõ" — agent sẽ hỏi lại đúng chỗ đó, không tự bịa.

## 1. Bài toán trong một câu

<vd: Chuyển hàng giữa hai cửa hàng cùng công ty, biết hàng đang đi đường, nhận thiếu thì trả lại, không ghi kế toán trùng.>

## 2. Ai làm gì

| Người | Làm gì | Được xem / sửa gì |
|---|---|---|
| <vd: Thủ kho cửa hàng A> | <lập phiếu chuyển> | <chỉ hàng của cửa hàng A> |

## 3. Diễn biến thường gặp (từng bước)

1. <vd: A lập phiếu chuyển 8 hộp sang B, quản lý duyệt.>
2. <…>

## 4. Ví dụ có số — phần quan trọng nhất

Mỗi ví dụ: **trước** → **việc xảy ra** → **sau** (kết quả đúng phải là gì). Agent sẽ biến từng dòng thành phép thử tự động.

| # | Trước | Việc xảy ra | Sau (kết quả đúng) |
|---|---|---|---|
| 1 | <A 20 hộp, B 0> | <A chuyển 8 sang B> | <A 12, đang đi đường 8, B 0> |
| 2 | <…> | <B nhận 6> | <B 6, còn đi đường 2> |
| 3 | <…> | <B trả lại 2> | <A 14, B 6, đi đường 0; tổng vẫn 20> |

## 5. Ngoại lệ — khi nào phải TỪ CHỐI

| # | Trường hợp | Phải xảy ra gì |
|---|---|---|
| 1 | <vd: bấm gửi hai lần> | <chỉ ghi một lần> |
| 2 | <vd: người cửa hàng C sửa phiếu của A> | <bị từ chối, không đổi gì> |

## 6. Quy định / chính sách

- <vd: nhận thiếu thì lập phiếu trả riêng, quản lý duyệt.>
- Quy tắc tiền, giá vốn, thuế: <ghi theo kế toán trưởng; chưa rõ thì ghi "chưa rõ">.

## 7. Yêu cầu Việt Nam (nếu có)

<hoá đơn điện tử, mẫu sổ, thông tư áp dụng… — không có thì ghi "không áp dụng">

## 8. Làm / chưa làm trong lần này

- Làm: <…>
- Chưa làm: <…>
