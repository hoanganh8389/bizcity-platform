# PHASE-011 — Business Accountability & Daily Close

<!-- [2026-12-21 09:52 PM Johnny Chu - Chu Hoàng Anh] BA-00 — mở phase theo Business Accountability & Daily Close v1.1 của chủ (giao 2026-12-21). -->

> **Trạng thái:** ◐ G0 xong, chủ duyệt canon 2026-12-21. BA-C1, BA-C2, BA-C3 đã sửa trong lõi (open-silk [#890](https://github.com/hoanganh8389/open-silk/pull/890)); còn BA-C4…BA-C7. Điểm BA: chưa đo, 0/20 ca có căn cứ. <!-- [2026-12-21 11:16 PM Johnny Chu - Chu Hoàng Anh] BA-1 — cập nhật sau open-silk #890 -->
> **Áp dụng cho:** bizcity-platform · open-silk · open-ketoan
> **Canon:** [BA-01…BA-13](../../canon/BUSINESS-ACCOUNTABILITY-CANON.md) · **Chuẩn:** [`bizcity_accountability@1`](../../standard/BIZCITY-ACCOUNTABILITY-v1.md) (nháp) · **Bản giao gốc:** [hướng dẫn tích hợp và prompt](20-HUONG-DAN-TICH-HOP.md)

**Kết luận:** phần lớn W1–W6 đã có trong Workspace Framework v1 của open-silk ([#887](https://github.com/hoanganh8389/open-silk/pull/887), ADR-0024), merge tối 21/12, sau commit mà bản giao rà. Phase này không dựng lại. Việc còn lại là vá các chỗ hở chưa sửa ở bảng dưới, rồi chứng minh bằng ca chạy thật.

## Đã đọc

Rà ban đầu bằng đọc mã, chưa chạy ứng dụng: bizcity-platform `2db6c174` · open-silk `c3f5a628` · open-ketoan `d47692dd6`. Các ô ghi BA-C1…BA-C3 đã cập nhật theo open-silk `2ec6ef90`.

## Ma trận luật → hiện có → thiếu

"Có ca gần" nghĩa là lõi có ca thử hành vi tương tự. Chưa ca nào được tính là AC đạt.

| Ca | Đã có ở open-silk | Còn thiếu | Nơi làm |
|---|---|---|---|
| AC01 | Phát hiện giữ riêng từng mã, không bù trừ | ca hai lô −2 / +2 | open-ketoan |
| AC02 | Cổng danh sách nhân sự `workspace-roster` | không nhận ra một user ứng với hai nhân sự | open-silk, BA-C5 |
| AC03 | Có ca gần: F02, F03 | ca trùng mã kho và phiếu | open-ketoan |
| AC04 | Ngày kinh doanh nằm trong định danh nghĩa vụ | ngày mặc định của bàn cứng UTC+7, cắt lúc 00h | open-silk BA-C4, open-ketoan BL-30 |
| AC05 | Có ca gần: F07, F09; không biết số dự kiến thì "chưa đo" | điểm nghỉ kèm lý do | open-silk BA-C6 |
| AC06 | Nhận việc có khoá dòng và phiên bản | chưa thấy ca hai người nhận cùng lúc | open-silk |
| AC07 | Có ca gần: F06; lần nhận cũ thành `stale` | ca quản lý thấy việc cần phân công; đường chuyển cấp đã có (BA-C2) | open-silk |
| AC08 | `core.task.escalate` trả `unresolved`, lần sau thử lại; nghĩa vụ và phần chuyển tiếp quá hạn được chuyển lên (BA-C2, #890) | app khai `escalateRole`; ca chạy ở app thật | open-ketoan |
| AC09 | Có ca gần: F06, F07 | ca 98/100 trọn chuỗi | open-ketoan |
| AC10 | Ký chuyển tiếp phải nêu mã, lý do, và đã có người nhận với hạn mới; phần còn lại mở tới khi kiểm lại hết chênh (BA-C1, #890) | ca chạy ở app thật | open-ketoan |
| AC11 | Có ca gần: F04, F08 | — | open-silk |
| AC12 | Không màn nào ghi "đã ký số" | bàn và phiếu chốt chưa hiện mã xác nhận | open-silk BA-C7 |
| AC13 | Có ca gần: F08 | hai vai ký độc lập | open-silk: tách hai bước |
| AC14 | Có ca gần: F08 | kỳ kế toán vẫn khoá | open-ketoan, L1-C24, L1-C25 |
| AC15 | — | phép đếm toàn chuỗi; quy tắc đã có ở `day` | open-silk BA-C6 |
| AC16 | Hai danh sách việc lọc theo người trước khi giới hạn, bị cắt thì báo `truncated` (BA-C3, #890) | ca chạy ở app thật | open-ketoan |
| AC17 | Quy ước ở canon BA-11 | ca chạy | open-ketoan |
| AC18 | Failure Ledger liên kết sợi | ca chạy | open-ketoan |
| AC19 | `accountability-check steps` | nối vào quy trình PR của repo áp dụng | bizcity-platform, open-ketoan |
| AC20 | — | dựng lại độc lập và ngưỡng tải chốt trước khi đo | open-silk |

## Chỗ hở ở lõi

| Mã | Chỗ hở | Hệ quả | Hướng sửa | Trạng thái |
|---|---|---|---|---|
| BA-C1 | `signDuty` ký có chuyển tiếp thì đặt việc thành `done`; không có người nhận hay hạn | phần còn treo biến khỏi mọi hàng việc. Trái BA-07 | người nhận phải nhận việc, có hạn mới, rồi mới ký được (`core.duty.carry`, `core.duty.settle`) | ☑ #890, L-228 |
| BA-C2 | `syncDuties` tạo việc không có vai chuyển cấp; `DutyDef` không có chỗ khai | chốt ngày quá hạn không bao giờ được chuyển lên. Trái BA-06 | vai chuyển cấp tuỳ chọn `escalateRole`; thiếu tuyến thì độ phủ báo `NO_ESCALATION` | ☑ #890, L-229, L-231 |
| BA-C3 | việc đã chuyển cấp đọc 500 dòng đầu (`core.workspace.queue`) hoặc 1.000 dòng (danh sách cũ) rồi mới lọc người giữ; không báo bị cắt | quản lý có thể không thấy việc của mình. Trái BA-10 | lọc trước khi giới hạn, bị cắt thì báo `truncated` | ☑ #890, L-230 |
| BA-C4 | `businessDay` cứng UTC+7, cắt 00h | 02h sáng, cửa hàng cắt lúc 04h mở bàn thấy sai ngày | cổng lịch theo nơi, mặc định như cũ | ☐ |
| BA-C5 | danh sách nhân sự không kiểm một user ứng với hai người | ký mà không biết là nhân sự nào | trạng thái "mơ hồ" trong độ phủ, chặn bước cần định danh. Theo Q-BA-2: app nhân sự giữ liên kết, lõi chỉ có cổng đọc | ☐ |
| BA-C6 | không có phép gộp trạng thái chốt theo tập điểm dự kiến | H.O không có số 490/500 | action chỉ đọc, dùng quy tắc của `day` | ☐ |
| BA-C7 | màn chốt không đưa mã xác nhận (`evidenceId` + `hash`) ra cho người ký | không tra ngược được từ màn hay bản in | hiện mã ở lịch sử quyết định; kiểm bản ghi có đủ `content_hash` và ghế | ☐ |

BA-C1…BA-C3 đều có ca tái hiện, đỏ trên mã cũ và xanh sau khi sửa; bài học ở `docs/LOI-DA-GAP.md` của open-silk. BA-C4…BA-C7 mới tìm thấy khi đọc mã, cần Core Admission; bước đầu của mỗi việc là ca thử đỏ.

**App cần làm khi nâng cấp:** thêm bước nhận việc trước khi ký có chuyển tiếp, khai `escalateRole` cho từng nghĩa vụ, và để phép kiểm thôi trả mã chênh khi việc đã xử lý xong (nếu không, phần chuyển tiếp mở mãi). Người ký được tự nhận phần còn lại. Thay đổi này chưa có trong 0.9.9, dự kiến từ 0.9.10, kèm migration 0034.

## Giao việc

| Cổng | Việc | Repo | Trạng thái |
|---|---|---|---|
| G0 | Canon, chuẩn nháp, schema, danh mục ca, bộ kiểm, ma trận | bizcity-platform | xong |
| G1 | Ca đỏ rồi sửa BA-C1, BA-C2, BA-C3 trong lõi và app mẫu `templates/workspace-app` | open-silk | xong, [#890](https://github.com/hoanganh8389/open-silk/pull/890) (`2ec6ef90`), chưa phát hành |
| G1 | BA-C4, BA-C5, BA-C6, BA-C7 | open-silk | chưa làm |
| G2 | Kiểm gói phát hành thật | open-silk | chưa làm |
| G3 | Bổ sung khuôn 20 mục; hành trình nhận CK001 tại kho 106; Store Day L1-C18…L1-C26 | open-ketoan | BL-30 đang có người giữ chỗ (mô hình thuần) |

## Đã quyết <!-- [2026-12-21 09:56 PM Johnny Chu - Chu Hoàng Anh] BA-00 — chủ trả lời Q-BA-1, Q-BA-3 -->

| Mã | Quyết định của chủ, 2026-12-21 |
|---|---|
| Q-BA-1 | BA-01…BA-13 là canon |
| Q-BA-3 | "SHUID" là viết nhầm; cần định danh duy nhất dạng băm như ký số. Dùng mã xác nhận ở chuẩn §4b |
| Q-BA-2 | App nhân sự giữ liên kết user ↔ nhân sự theo hiệu lực; lõi chỉ có cổng đọc <!-- [2026-12-21 10:00 PM Johnny Chu - Chu Hoàng Anh] BA-00 — chủ trả lời Q-BA-2, Q-BA-4 --> |
| Q-BA-4 | Chốt có chuyển tiếp: người nhận phải nhận việc trước khi ký |
