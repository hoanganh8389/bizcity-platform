# FL-06c — Khối agent khi repo không có công cụ tra (đề xuất)

<!-- [2026-12-07 12:00 PM Johnny Chu - Chu Hoàng Anh] FL-06c — đề xuất làm rõ khối `bizcity:failure-ledger@1` cho repo không có `kiem-loi-da-gap`; chỉ tài liệu, chưa sửa mẫu. -->

> **Trạng thái:** ĐÃ CHỐT 2026-12-07 (§6b). PR #82 là đề xuất; mẫu được sửa ở PR sau.
> **Người đọc:** chủ dự án (quyết) và người chép khối vào repo khác.
> **Gốc vấn đề:** open-setup (bizcity-open-setup #78) đã chép nguyên khối; khối dẫn `node tools/kiem-loi-da-gap.mjs`, repo đó không có tệp này. Chú thích trong khối ("repo khác trỏ tới bản của open-silk") chỉ là gợi ý, không nói agent phải làm gì khi không gọi được lệnh.

## 1. Khoảng trống

Khối cấm hiểu "không có kết quả" là an toàn và nói `unavailable` không phải pass, nhưng **không nêu rõ**: *không có công cụ để gọi* cũng là `unavailable`. Agent ở repo như open-setup có thể (a) bỏ qua bước tra vì lệnh không chạy được, hoặc (b) tự suy ra "sổ không có gì nên an toàn". Cả hai trái Canon FL-001 (không có kết quả ≠ an toàn).

## 2. Đề xuất

Thêm **hai câu** vào khối, không đổi luật nào:

> Nếu repo không có công cụ tra (hoặc không gọi được), coi như `unavailable`: **việc rủi ro dừng và báo người dùng**, việc thường ghi rõ "chưa tra được sổ lỗi". Repo có bộ tra riêng (vd `ops/preflight/`) thì khai ngay dưới khối này, ngoài vùng marker; bộ đó vẫn phải tuân luật của khối (thiếu / cũ bằng chứng không là pass).

Không thêm đường dẫn cứng tới open-silk, không thêm công cụ, gói hay dịch vụ.

## 3. Phương án đã cân và lý do không chọn

| Phương án | Vì sao không |
|---|---|
| Mỗi repo một biến thể khối | Trôi lệch; mất ý "chép nguyên khối" (marker một nguồn). |
| Chép công cụ open-silk vào repo khác | Kéo theo sổ, bản đồ, biên nhận; trùng chức năng, phải đồng bộ. |
| Để nguyên | Giữ khoảng trống §1. |

## 4. Phiên bản

Hai câu chỉ **làm rõ** điều khối đã nói (`unavailable` không là pass), không đổi hành vi hợp lệ cũ. Đề xuất **giữ `@1`**, vì check `ops/preflight/preflight.mjs` của open-setup so khớp chuỗi `bizcity:failure-ledger@1`; tăng lên `@2` sẽ làm cảnh báo "thiếu khối" xuất hiện lại ở mọi repo đã chép cho tới khi chép lại. Nếu chủ muốn `@2` thì phải sửa check đó cùng PR.

## 5. Việc theo sau khi chốt (mỗi việc một PR, theo chủ từng repo)

1. bizcity-platform: sửa mẫu `AGENTS-khoi.md` (+ `SKILL.md` nếu có câu trùng ý).
2. open-setup: chép lại khối vào `AGENTS.md`; khai `ops/preflight/` ngoài marker.
3. Các repo khác đã chép khối: chép lại. **Chưa kiểm** repo nào đã chép; cần liệt kê trước khi làm.

## 6. Câu hỏi mở

| Mã | Câu hỏi |
|---|---|
| Q-FL6C-1 | Giữ `@1` (đề xuất) hay tăng `@2` kèm sửa check của open-setup? |
| Q-FL6C-2 | Có muốn một check `SC-*` kiểm khối agent đồng bộ với mẫu (hiện chưa có; sẽ là đề xuất riêng, không làm ở đây)? |

## 6b. Quyết định (2026-12-07, chủ dự án)

- **Q-FL6C-1: giữ `@1`.**
- **Q-FL6C-2: check `SC-*` đồng bộ khối agent làm ở phase khác**, không trong FL-06c.
- Đề xuất §2 được duyệt; PR sửa mẫu ghi ở CHANGELOG.
- Khối đang giữ ở repo khác (kiểm `origin/main` 2026-12-07): chỉ open-setup (#78); open-silk, open-ketoan, open-cake, open-kiot chưa chép.

## 7. Giới hạn

Chưa chạy gì; không có bằng chứng agent thật hành xử sai ở open-setup — đây là khoảng trống đọc từ chữ của khối, không phải sự cố quan sát được. Bộ eval người chấm (`skills/failure-ledger/EVAL.md`) chưa có ca cho tình huống "không có công cụ"; nên thêm một ca khi sửa mẫu.
