# Lint Scoreboard — sổ tập trung

<!-- Tệp SINH bởi `node tools/lint.mjs board` từ ledger/lint/. Không sửa tay; npm test chạy board --check. -->

Một nhóm chỉ số của bảng điểm chất lượng, theo chuẩn [`bizcity_lint@1`](../../docs/standard/BIZCITY-LINT-v1.md) §8. "Phát hiện" là nghi vấn máy tìm thấy, chưa chắc là lỗi. Độ chính xác chỉ tính trên nhãn đã rà.

## Theo repo (lượt mới nhất)

| Repo | Ngày (số lượt) | Commit | Cổng | Tệp | Phát hiện | Mới | Đã trả | Đệm trúng | Thời gian | Gọi model | Token |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| open-cake | 2026-12-15 (3) | 7d079c1d | không có vi phạm bị chặn | 199 | 0 | 0 | 0 | 0 % | 0.6 s | 0 | 0 |
| open-ketoan | 2026-12-15 (4) | 278e1d62 | không có vi phạm bị chặn | 2350 | 0 | 0 | 0 | 0 % | 7.1 s | 0 | 0 |
| open-kiot | 2026-12-15 (4) | 8328447e | không có vi phạm bị chặn | 50 | 0 | 0 | 0 | 0 % | 0.3 s | 0 | 0 |
| open-silk | 2026-12-15 (3) | 23bd2ae0 | không có vi phạm bị chặn | 824 | 0 | 0 | 0 | 0 % | 2.7 s | 0 | 0 |

## Theo luật

| Luật | Phiên bản | Nấc | open-cake | open-ketoan | open-kiot | open-silk | Đúng | Nhầm | Chưa rõ | Độ chính xác (hiệu chỉnh) | Độ chính xác (giữ riêng) |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| LINT-001 Test không tự chứng minh | 0.2.0 | shadow | 0 | 0 | 0 | 0 | 0 | 0 | 0 | chưa đo | chưa đo |
| LINT-002 Không lưu trùng nội dung lớn | 0.1.0 | shadow | 0 | 0 | 0 | 0 | 0 | 0 | 0 | chưa đo | chưa đo |
| LINT-003 Phần đầu prompt không biến động | 0.1.0 | shadow | 0 | 0 | 0 | 0 | 0 | 0 | 0 | chưa đo | chưa đo |
| LINT-004 Không sửa, xoá dữ liệu ngoài phạm vi đơn vị | 0.2.0 | shadow | 0 | 0 | 0 | 0 | 0 | 14 | 23 | 0 % | chưa đo |
| LINT-005 Mô tả API phải thêm thông tin | 0.1.0 | shadow | 0 | 0 | 0 | 0 | 0 | 0 | 0 | chưa đo | chưa đo |
| LINT-006 Bản chép của lõi không lệch lặng lẽ | 0.1.0 | shadow | không áp dụng | không áp dụng | không áp dụng | không áp dụng | 0 | 0 | 0 | chưa đo | chưa đo |

## LINT-004: lệnh sửa / xoá được bảo vệ bằng gì

| Repo | Điều kiện đơn vị | Chỉ RLS | Rào trước đó | Bảng chung | Bảng chưa biết | Phát hiện |
|---|---:|---:|---:|---:|---:|---:|
| open-cake | 25 | 13 | 0 | 1 | 8 | 0 |
| open-ketoan | 185 | 207 | 0 | 16 | 1 | 0 |
| open-kiot | 2 | 0 | 0 | 0 | 0 | 0 |
| open-silk | 60 | 43 | 0 | 39 | 2 | 0 |

## Chưa đo

- **Recall, F1 trên mã thật:** cần tập có nhãn đủ cả chỗ bị bỏ sót, do người độc lập gán.
- **Người rà độc lập:** 0 / 2 tệp nhãn. Nhãn do người viết luật gán thì chưa đủ để nâng nấc.
- **Lớp semantic:** chưa gọi model lần nào; 0 token là vì chưa chạy, không phải vì tiết kiệm.
- **Tái diễn, tái sử dụng đã kiểm chứng, lợi ích ròng, chi phí mỗi phát hiện đúng:** cần PR sửa thật và thời gian rà; chưa có mẫu.
