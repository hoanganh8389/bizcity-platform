# `bizcity_accountability@1` — Trách nhiệm nghiệp vụ và chốt ngày: hình dữ liệu và phép kiểm

<!-- [2026-12-21 09:52 PM Johnny Chu - Chu Hoàng Anh] BA-13 — chuẩn mới, bản nháp, theo Business Accountability & Daily Close v1.1 của chủ (giao 2026-12-21). -->

> **Phiên bản:** 0.1.0-draft · 2026-12-21 · **Trạng thái:** Nháp; canon đã duyệt 2026-12-21, chưa repo nào bật phép kiểm · **Trụ:** T13
> **Nguyên tắc:** [canon BA-01…BA-13](../canon/BUSINESS-ACCOUNTABILITY-CANON.md) · **Việc và ma trận:** [PHASE-011](../phases/PHASE-011-BUSINESS-ACCOUNTABILITY/README.md)
> **Máy đọc:** [schema](../../schema/accountability/accountability.schema.json) · [danh mục 20 ca](../../schema/accountability/cases.json) · bộ kiểm `node tools/accountability-check.mjs`

## 0. Một câu

Canon nói ai phải chịu trách nhiệm gì. Tệp này nói bằng chứng của việc đó có hình thế nào và đếm ra sao, để hai người đếm ra cùng một số.

## 1. Không làm lại thứ đã có

| Cần | Dùng | Không làm ở đây |
|---|---|---|
| Ghế, phạm vi, bàn, việc, kiểm, ký, độ phủ | `opensilk_workspace@1` ở open-silk (ADR-0024) | hợp đồng ghế hay trạng thái chốt thứ hai |
| Định danh hàng, đơn vị, chứng từ | [SPINE](BIZCITY-SPINE-v1.md), [DOCUMENT](BIZCITY-DOCUMENT-v1.md) | mã mới cho năm chiều |
| Lượt kiểm thử | [VERIFICATION-RUN](BIZCITY-VERIFICATION-RUN-v1.md); biên nhận ở đây chỉ dẫn `run_id` | sổ bằng chứng thứ hai |
| Lỗi phần mềm và bài học | Failure Ledger, [SILK-THREAD](BIZCITY-SILK-THREAD-v1.md) | sổ lỗi thứ hai |

## 2. Năm trạng thái trong một ngày

Báo cáo của H.O dùng năm trạng thái. Trạng thái của Workspace ánh xạ sang như sau:

| Báo cáo ngày | Workspace | Ghi chú |
|---|---|---|
| `clean` sạch | `signed`, không có mã chuyển tiếp | |
| `carried` có chuyển tiếp | `signed`, `carriedForward` khác rỗng | phải có đủ căn cứ ở §4 |
| `blocked` bị chặn | `blocked`, `open` | |
| `waiting` chờ ký | `ready` | |
| `recheck` cần kiểm lại | `needs_recheck` | bản đã ký vẫn giữ |

Điểm không gửi gì, hoặc gửi hai trạng thái khác nhau, là **chưa xác định**. Không xếp vào nhóm nào trong năm nhóm trên.

## 3. Đếm một ngày (`day`)

1. Mẫu số là tập mã điểm lấy từ lịch, không phải số điểm đã gửi. Không có lịch thì kết quả là **chưa đo**, không phải 0.
2. Mỗi điểm đếm một lần. Mã trùng hay mã lạ được nêu tên và không bù cho điểm thiếu.
3. Điểm nghỉ được loại khi có lý do. Một mã vừa phải mở vừa được loại thì cả ngày là chưa đo.
4. Cần theo dõi = dự kiến − sạch. Chưa chốt hiệu lực = dự kiến − sạch − chuyển tiếp.
5. Chỉ xanh khi mọi điểm sạch, không mã trùng, không mã lạ.

## 4. Căn cứ của chốt có chuyển tiếp

Đủ năm trường: lý do, người duyệt, người đã nhận, hạn mới, tham chiếu việc gốc. Không có khối căn cứ thì điểm đó tính là **bị chặn**. Có khối mà thiếu trường thì tệp bị từ chối.

## 4b. Mã xác nhận <!-- [2026-12-21 09:56 PM Johnny Chu - Chu Hoàng Anh] BA-08 — chủ chốt 2026-12-21: định danh duy nhất dạng băm cho mỗi lần xác nhận -->

- Mỗi lần xác nhận hay ký có một mã duy nhất: `evidenceId` + `hash` (`sha256:…`) của biên nhận [EVIDENCE](BIZCITY-EVIDENCE-v1.md) do hành động ký trả về. Dùng lại mã này, không sinh mã khác.
- Màn hình, bản in và tệp xuất của một lần xác nhận hiện mã này để tra ngược.
- Bản ghi của mã phải dẫn tới người, ghế, đối tượng, phiên bản và `content_hash` đã ký.
- Mã không thay chữ ký số. Bước bắt buộc ký số mà chỉ có mã này thì vẫn chờ (AC12).

## 5. Điểm BA-13 (`score`)

- 20 ca × 5 điểm, mẫu số khoá trong danh mục. Đổi phạm vi thì lên phiên bản bộ kiểm.
- Kết luận theo trạng thái, không theo ngưỡng điểm: có lỗi là **CHẶN**; không lỗi nhưng chưa đủ 20 ca đạt là **CHƯA ĐỦ**; 20/20 mới là **ĐẠT BỘ AC**.
- Đạt mà không có biên nhận là **thiếu căn cứ**, 0 điểm. Lỗi không có biên nhận vẫn chặn, nhưng không tính là đã chạy.
- AC20 có ba nhánh 500, 700 và 10.000 điểm. Thiếu một nhánh thì ca chưa đạt.
- Tệp có `simulated: true` luôn in nhãn giả lập và không ghi được vào lịch sử.
- Khi mã, cấu hình hay hợp đồng liên quan đổi, người kiểm đặt ca về `stale`. Bộ kiểm chỉ tự nhận ra hạn `valid_until`.

Bản đọc `BA-SCOREBOARD.md` sinh bằng `score … --md`. Thêm `--lanes` để hiện bảng bốn lane của open-ketoan; điểm lane không cộng vào điểm BA.

## 6. Bảng bước (`steps`)

Mỗi bước nghiệp vụ mới khai: bộ phận, đầu mối chịu trách nhiệm cuối, vai làm, vai kiểm, hạn, nguồn dự kiến, bằng chứng, điều kiện xong, cách xử lý khi chưa xong, bước kế, ca từ chối và năm chiều. Chiều không áp dụng phải ghi lý do (`none_because`). Mẫu: [CK001](../../schema/accountability/vectors/ck001.steps.json).

Đủ khai báo chưa phải là đã chạy đạt.

## 7. Phép kiểm

| Mã | Kiểm |
|---|---|
| SC-BA-1 | danh mục đủ 20 ca × 5 điểm, mỗi ca thuộc một nhóm |
| SC-BA-2 | điểm, độ phủ, kết luận, lịch sử chỉ thêm |
| SC-BA-3 | phép đếm một ngày |
| SC-BA-4 | bảng bước thiếu trường nào thì nêu tên trường đó |

Bộ kiểm không mở biên nhận trong sổ bằng chứng, không xác minh chữ ký số và không thay người nghiệm thu. Không đưa tên nhân viên, mã phiếu thật hay kết quả của từng cửa hàng vào GitHub.
