# PHASE-011 — Business Accountability & Daily Close

<!-- [2026-12-21 09:52 PM Johnny Chu - Chu Hoàng Anh] BA-00 — mở phase theo Business Accountability & Daily Close v1.1 của chủ (giao 2026-12-21). -->

> **Trạng thái:** ◐ G0 xong, chủ duyệt canon 2026-12-21. Điểm BA: chưa đo, 0/20 ca có căn cứ.
> **Áp dụng cho:** bizcity-platform · open-silk · open-ketoan
> **Canon:** [BA-01…BA-13](../../canon/BUSINESS-ACCOUNTABILITY-CANON.md) · **Chuẩn:** [`bizcity_accountability@1`](../../standard/BIZCITY-ACCOUNTABILITY-v1.md) (nháp) · **Bản giao gốc:** [hướng dẫn tích hợp và prompt](20-HUONG-DAN-TICH-HOP.md)

**Kết luận:** phần lớn W1–W6 đã có trong Workspace Framework v1 của open-silk ([#887](https://github.com/hoanganh8389/open-silk/pull/887), ADR-0024), merge tối 21/12, sau commit mà bản giao rà. Phase này không dựng lại. Việc còn lại là vá các chỗ hở ở bảng dưới, rồi chứng minh bằng ca chạy thật.

## Đã đọc

Đọc mã, chưa chạy ứng dụng. bizcity-platform `2db6c174` · open-silk `c3f5a628` · open-ketoan `d47692dd6`.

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
| AC07 | Có ca gần: F06; lần nhận cũ thành `stale` | quản lý thấy việc cần phân công | open-silk, theo BA-C2 |
| AC08 | `core.task.escalate` trả `unresolved`, lần sau thử lại | nghĩa vụ chốt ngày không vào luồng chuyển cấp | open-silk BA-C2 |
| AC09 | Có ca gần: F06, F07 | ca 98/100 trọn chuỗi | open-ketoan |
| AC10 | Ký chuyển tiếp phải nêu mã và lý do | không cần người nhận, hạn mới; ký xong việc đóng luôn | open-silk BA-C1 |
| AC11 | Có ca gần: F04, F08 | — | open-silk |
| AC12 | Không màn nào ghi "đã ký số" | bàn và phiếu chốt chưa hiện mã xác nhận | open-silk BA-C7 |
| AC13 | Có ca gần: F08 | hai vai ký độc lập | open-silk: tách hai bước |
| AC14 | Có ca gần: F08 | kỳ kế toán vẫn khoá | open-ketoan, L1-C24, L1-C25 |
| AC15 | — | phép đếm toàn chuỗi; quy tắc đã có ở `day` | open-silk BA-C6 |
| AC16 | Hàng việc của bàn đọc tới 5.000 việc và báo khi bị cắt | danh sách cũ cắt ở 1.000; việc đã chuyển cấp lọc sau giới hạn | open-silk BA-C3 |
| AC17 | Quy ước ở canon BA-11 | ca chạy | open-ketoan |
| AC18 | Failure Ledger liên kết sợi | ca chạy | open-ketoan |
| AC19 | `accountability-check steps` | nối vào quy trình PR của repo áp dụng | bizcity-platform, open-ketoan |
| AC20 | — | dựng lại độc lập và ngưỡng tải chốt trước khi đo | open-silk |

## Đề xuất cho lõi (chưa sửa mã, cần Core Admission)

| Mã | Chỗ hở | Hệ quả | Hướng sửa |
|---|---|---|---|
| BA-C1 | `signDuty` ký có chuyển tiếp thì đặt việc thành `done`; không có người nhận hay hạn | phần còn treo biến khỏi mọi hàng việc. Trái BA-07 | bắt buộc người nhận và hạn; cùng giao dịch mở việc nối tiếp, dẫn việc gốc |
| BA-C2 | `syncDuties` tạo việc không có vai chuyển cấp; `DutyDef` không có chỗ khai | chốt ngày quá hạn không bao giờ được chuyển lên. Trái BA-06 | thêm vai chuyển cấp tuỳ chọn vào `DutyDef`; nghĩa vụ thiếu tuyến thì độ phủ báo |
| BA-C3 | việc đã chuyển cấp đọc 500 dòng đầu (`core.workspace.queue`) hoặc 1.000 dòng (danh sách cũ) rồi mới lọc người giữ; không báo bị cắt | quản lý có thể không thấy việc của mình. Trái BA-10 | lọc trước khi giới hạn, hoặc đọc theo trang và báo `truncated` |
| BA-C4 | `businessDay` cứng UTC+7, cắt 00h | 02h sáng, cửa hàng cắt lúc 04h mở bàn thấy sai ngày | cổng lịch theo nơi, mặc định như cũ |
| BA-C5 | danh sách nhân sự không kiểm một user ứng với hai người | ký mà không biết là nhân sự nào | trạng thái "mơ hồ" trong độ phủ, chặn bước cần định danh |
| BA-C6 | không có phép gộp trạng thái chốt theo tập điểm dự kiến | H.O không có số 490/500 | action chỉ đọc, dùng quy tắc của `day` |
| BA-C7 | màn chốt không đưa mã xác nhận (`evidenceId` + `hash`) ra cho người ký | không tra ngược được từ màn hay bản in | hiện mã ở lịch sử quyết định; kiểm bản ghi có đủ `content_hash` và ghế |

Ba chỗ hở đầu tìm thấy khi đọc mã, chưa viết ca tái hiện. Bước đầu của mỗi việc là ca thử đỏ.

## Giao việc

| Cổng | Việc | Repo | Trạng thái |
|---|---|---|---|
| G0 | Canon, chuẩn nháp, schema, danh mục ca, bộ kiểm, ma trận | bizcity-platform | xong |
| G1 | Ca đỏ rồi sửa BA-C1, BA-C2, BA-C3 trong app mẫu `templates/workspace-app` | open-silk | chưa làm |
| G1 | BA-C4, BA-C5, BA-C6, BA-C7 | open-silk | chưa làm |
| G2 | Kiểm gói phát hành thật | open-silk | chưa làm |
| G3 | Bổ sung khuôn 20 mục; hành trình nhận CK001 tại kho 106; Store Day L1-C18…L1-C26 | open-ketoan | BL-30 đang có người giữ chỗ (mô hình thuần) |

## Đã quyết <!-- [2026-12-21 09:56 PM Johnny Chu - Chu Hoàng Anh] BA-00 — chủ trả lời Q-BA-1, Q-BA-3 -->

| Mã | Quyết định của chủ, 2026-12-21 |
|---|---|
| Q-BA-1 | BA-01…BA-13 là canon |
| Q-BA-3 | "SHUID" là viết nhầm; cần định danh duy nhất dạng băm như ký số. Dùng mã xác nhận ở chuẩn §4b |

## Chờ chủ quyết

| Mã | Câu hỏi | Đề xuất |
|---|---|---|
| Q-BA-2 | Repo nào giữ liên kết user ↔ nhân sự theo hiệu lực? Trục `employee` còn ghi nợ ở R-CANON-18 | app nhân sự giữ; lõi chỉ có cổng đọc |
| Q-BA-4 | Chốt có chuyển tiếp: bắt buộc người nhận đã nhận trước khi ký? | có, theo BA-07 |
