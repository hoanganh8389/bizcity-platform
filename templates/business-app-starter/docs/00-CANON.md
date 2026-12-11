# 00-CANON — <tên app>

<!-- [2026-12-11 09:35 PM Johnny Chu - Chu Hoàng Anh] BAS-02 — mẫu tài liệu Business App Starter cho repo nghiệp vụ -->

> Riêng của app. Không chép canon chung; chỉ trỏ tới chuẩn đang ghim.

## 1. Mục đích

<một đoạn, lấy từ BUSINESS-SPEC §1>

## 2. Năm câu trục / sổ (BIZCITY-APP-SKELETON-v1 §1)

Không áp dụng câu nào thì ghi "không áp dụng — <lý do>", không tự bịa.

| # | Câu hỏi | Trả lời |
|---|---|---|
| 1 | Sổ chỉ thêm của app | |
| 2 | ID trục, ai mint, dạng gì | |
| 3 | Trục của app khác đang dùng (bản sao / tham chiếu / danh mục cục bộ) | |
| 4 | Chứng từ phát hành (`doc_ref`), nối với chứng từ app khác | |
| 5 | Cửa nạp duy nhất vào sổ | |

## 3. Chủ dữ liệu và ranh giới

| Dữ liệu | Chủ | App này làm gì với nó |
|---|---|---|
| Sổ kế toán, giá vốn | Open-Kế toán | gửi chứng từ / sự kiện theo hợp đồng; không ghi trực tiếp |

## 4. Đang ghim

| Thứ | Bản / SHA |
|---|---|
| Lõi open-silk (`@bizcity/*`) | <từ package.json> |
| `bizcity.lock.json` | <digest> |
| bizcity-platform (chuẩn, khối chung) | <SHA> |
