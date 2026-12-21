<!-- [2026-12-21 09:52 PM Johnny Chu - Chu Hoàng Anh] BA-00 — nguyên văn bản giao v1.1 của chủ, 2026-12-21. Hiện trạng mới hơn ở README của phase. -->

# Business Accountability & Daily Close · Hướng dẫn tích hợp và prompt triển khai

**21/12/2026 · Dùng với BIZCITY-BUSINESS-ACCOUNTABILITY-DAILY-CLOSE-v1.1.md**

Mục đích là biến nguyên tắc quản trị thành hợp đồng, màn hình và ca kiểm có thể bàn giao. Các ID BA và AC ở đây là ký hiệu của tài liệu, chưa được cấp mã trong repo. Nguồn đối chiếu theo commit ở cuối. Đây là đánh giá tĩnh, chưa chạy ứng dụng, CI, nâng cấp cơ sở dữ liệu hay đo tải.

## 1. Kết quả rà soát có ảnh hưởng tới thiết kế

| Căn cứ | Điều đã xác minh | Việc cần chốt hoặc kiểm |
|---|---|---|
| 1–4 | CANON chung đã chuyển về bizcity-platform. SPINE có các định danh xuyên app | Đưa năm chiều quản trị vào chuẩn bao ngoài, không thay SPINE. Rà liên kết cũ tới open-hub |
| 2, 5, 18 | CANON còn ghi nợ trục employee. Mã nhân sự của ứng dụng đã tham chiếu employees và employee_id | Chốt nơi sở hữu liên kết user ↔ nhân sự ↔ phân công theo hiệu lực, trường hợp chưa kết nối, nghỉ việc và nhiều đơn vị |
| 6–8, 15, 19 | UIF là Universal Item Framework. Chứng từ có doc_ref, phiên bản, liên kết, ký theo vai | Không tự tạo một chuẩn UDF song song. Chưa xác minh quy ước SHUID trong các nguồn này |
| 10–13 | Có cơ chế giao người hoặc ghế, hạn, chuyển cấp, bằng chứng quyền, điều kiện workflow và nháp | Chứng minh từ gói app thực cài đến màn thật, nhất là nhận việc độc quyền, ca hết hạn và ký đúng phiên bản |
| 12 | ADR-0022 còn ghi Proposed với hai luật đọc chờ xác nhận. Ghế có thể có nhiều người giữ | Phải chốt ai được nhìn, ai được nhận, ai được đóng. Người quản lý cao hơn không mặc nhiên là chủ việc |
| 12 | ADR mô tả My Tasks đọc tới 1.000 việc ghế mở trong tenant rồi lọc. Chuyển cấp một lần. Thiếu đường dẫn cơ cấu có thể nhảy lên tenant | Đo trường hợp hơn 1.000 việc, xác minh triển khai thật. Lọc theo phạm vi trước giới hạn/phân trang, kiểm cả người nhận về sau |
| 9, 14, 22 | One Silk phân biệt sự cố nghiệp vụ với bài học lỗi, có liên kết và bằng chứng riêng | Không đưa dữ liệu khách hàng, người, chứng từ thật vào sổ lỗi công khai |
| 17, 20–21 | Khuôn có bước “ai, ở đâu, làm gì, ra gì”. BL-30 có 9 ca và quyết định nghiệp vụ | Bổ sung hạn, người kế, điều kiện chốt và đường kiểm. Có ca mô tả chưa đồng nghĩa ca chạy đạt |

Điểm cần đọc đúng ở BL-30 là cửa hàng trưởng đóng ngày, kế toán trưởng mở lại bằng quyền riêng, mốc cắt theo chi nhánh mặc định 00h và có lịch sử thay đổi. Không suy ra người nhận escalation được mở lại ngày. Quy tắc cụ thể này thuộc Open Kế toán.

## 2. Phân việc theo repo

| Chủ trì | Đầu ra kiểm được | Điểm nối |
|---|---|---|
| bizcity-platform | PR cập nhật docs/canon, phiên bản và tác động từng app. Đăng ký trong docs/standard, hợp đồng có schema, vector đúng/sai, nguồn chuẩn duy nhất | SPINE, IDENTITY, USERS-ROLES, ITEM-LIFECYCLE, DOCUMENT, WORKFLOW, SILK-THREAD |
| open-silk | ADR theo quy trình Core Admission, mở rộng contracts/platform/web-shell/testing tại chỗ phù hợp. Cung cấp ví dụ cài gói độc lập | W1–W6 dưới đây. Không đưa tài khoản, SKU, quy tắc POS hay luật ghi sổ đặc thù vào lõi |
| open-ketoan | Trỏ CANON, cập nhật khuôn nghiệp vụ, ghép nhân sự và đơn vị, nối Workspace, Store Day và nhận chuyển kho | H.O → HT12 → bàn người nhận → KHO01/M09 → M05 → kiểm lại. Luồng bán hàng M07/M08 → BL-30 |
| Repo ERP khác | Khai báo cấu hình theo loại việc, chạy lại bộ kiểm bằng dữ liệu giả lập của chính repo | Ví dụ CRM không có hàng, nhân sự không có chứng từ bán hàng. Không ép nghiệp vụ phải dùng tài khoản kế toán |

### W1–W6 cần bảo đảm gì

1. **W1 · Danh tính.** Cổng ánh xạ người và phân công theo thời gian trả trạng thái hợp lệ, thiếu, mơ hồ hoặc hết hạn. Giữ ID người nhận hiện hành và thông tin chứng minh lịch sử riêng. Sửa hồ sơ nhân sự không sửa người đã ký.
2. **W2 · Phạm vi.** Xác thực máy chủ và quyền từng hành động. Đường đọc, ghi, thống kê, export và MCP chặn khi không xác định được phạm vi. Kiểm tra hai phía chuyển hàng, hạn mức, giá vốn, tách người lập và người duyệt. Không dùng dữ liệu client khai làm bằng chứng quyền.
3. **W3 · Bàn.** Hiện việc đến hạn, việc được phép nhận, việc đã nhận, việc chờ bên khác, việc thiếu người và nguồn không đọc được thành trạng thái riêng. Đổi ghế phải hủy dữ liệu cũ. Hiển thị giờ cắt, cập nhật đến lúc nào, điều kiện chặn và hành động kế.
4. **W4 · Trách nhiệm.** Dùng entity_tasks và quy ước assignee hoặc seat. Nếu ghế dùng chung, lưu lịch sử người thực nhận qua cơ chế phù hợp, không buộc đặt đồng thời hai trường loại trừ nhau. Đặt hạn nhận và hạn hoàn thành, kiểm tranh chấp nhận, bàn giao, người nghỉ, thiếu tuyến chuyển cấp. Bổ sung kiểm lịch thực sự gọi cơ chế chuyển cấp.
5. **W5 · Kiểm và ký.** Conformance kiểm quy tắc, Reconciliation đối chiếu nguồn trên cùng mốc. Workflow phải lấy bằng chứng và số việc mở từ dữ liệu máy chủ. Kiểm lại quyền, phiên bản và phụ thuộc khi ký. Chốt có chuyển tiếp phải có nhánh quyết định riêng, không ghi giả openItems = 0. Ghi bằng chứng, lịch sử và outbox cùng giao dịch phù hợp.
6. **W6 · Độ phủ.** Tập kỳ vọng lấy từ lịch hoạt động, danh sách nhân sự và phân công dự kiến. So với tập thực nhận. Báo lý do thiếu, nhóm không chồng nhau và mốc dữ liệu. Khi có giao dịch muộn, đánh dấu đúng nhánh phụ thuộc. Không quét toàn bộ chuỗi khi một điểm thay đổi.

### Bổ sung trực tiếp vào khuôn 20 mục

| Mục | Câu hỏi phải trả lời trên mỗi bước thay đổi |
|---|---|
| 3, 6 | Phạm vi, bộ phận chủ trì, người trực, ai kiểm, nhận lúc nào, xong trước khi nào, chuyển ai? |
| 7, 8 | Nhìn từ người làm và quản lý thì sai ở đâu, bấm số nào đến hồ sơ nào? Có trạng thái thiếu người, quá hạn và không đủ quyền? |
| 9, 10 | Phép kiểm và số minh họa nào chứng minh chốt sạch, chuyển tiếp hoặc chặn? |
| 11–13 | Hợp đồng dữ liệu, 5 chiều, nguồn dự kiến, ảnh hưởng kho/sổ, thời điểm nào thay đổi dữ liệu thật? |
| 14, 15 | Phân biệt quyền làm với trách nhiệm. Ai được ký, ký kiểu gì, khi nào cần người khác, khi nào không được chuyển tiếp? |
| 16–18 | Gắn ca kiểm, bằng chứng, nguồn lỗi đã xác minh, Silk tái sử dụng và mã quy tắc |

**Mẫu một dòng đặc tả để contributor chép vào mục 6**

| Bước | Đơn vị và đối tượng | Bộ phận chủ trì | Vai thực hiện / kiểm | Hạn | Căn cứ và điều kiện đạt | Nếu chưa đạt |
|---|---|---|---|---|---|---|
| Nhận CK001 | Tenant nhận, kho 106, dòng 01, lô L02 | Kho nhận | Thủ kho / quản lý kho | 10h ngày D | Ghi nhận lượng thực, xác định phần còn treo và có người xử lý | Giao việc lúc 10h, báo quản lý, hẹn kiểm lại trước 12h |

Bước ghi nhận thực tế có thể đạt trong khi kết quả giao đủ chưa đạt. Cùng một dòng phải làm rõ đang đánh giá bước nào.

## 3. Hợp đồng minh họa cho một tình huống

Dữ liệu dưới đây là fixture giả lập nội bộ, không phải public API, DDL, tên module thực hay biên nhận ký số. Không xuất nguyên khối qua các tenant. Cặp tenant và ID cục bộ phải được chuyển sang tham chiếu SPINE khi ra ngoài ứng dụng.

```json
{
  "step": "confirm_receipt",
  "who": {
    "department": "receiving",
    "assigned_role": "storekeeper",
    "assignment_id": "G7",
    "user_id": "U17",
    "employee_id": "E42",
    "accountable_user_id": "U23"
  },
  "where": {
    "site": "retail-demo",
    "tenant": "shop-106",
    "tenant_id": 106,
    "branch_code": "NA01",
    "warehouse_code": "K106"
  },
  "when": {
    "business_date": "2026-12-21",
    "zone": "Asia/Ho_Chi_Minh",
    "due_at": "2026-12-21T10:00:00+07:00",
    "observed_at": "2026-12-21T10:05:00+07:00"
  },
  "what": {
    "item_id": "01ARZ3NDEKTSV4RRFFQ69G5FAV",
    "sku_at_date": "SKU001",
    "lot_ref": "L02",
    "uom": "Cái",
    "ratio": 1
  },
  "document": {
    "document_id": "D42",
    "doc_ref": "inventory.transfer:CK001",
    "version": 3,
    "line_ref": "01",
    "content_hash": "DEMO_ONLY_NOT_A_REAL_HASH"
  },
  "result": {
    "expected_qty": 100,
    "received_qty": 98,
    "pending_qty": 2,
    "receipt_step": "recorded",
    "reconciliation": "unresolved",
    "clean_close_allowed": false
  },
  "follow_up": {
    "case_ref": "CASE-01",
    "owner_user_id": "U23",
    "role": "warehouse_manager",
    "accepted_at": "2026-12-21T10:05:00+07:00",
    "due_at": "2026-12-21T12:00:00+07:00"
  }
}
```

Phải lấy dấu nội dung thực từ DOCUMENT trước khi ký. Dữ liệu giả trên không được qua cổng xác minh chữ ký. Định danh chủ thể, dấu nội dung và kết quả ký là ba dữ liệu khác nhau. SHUID chưa được dùng làm điều kiện thành công trong ví dụ.

### Bốn nhóm dữ liệu cần giữ

| Nhóm | Khóa logic và lịch sử | Nơi lưu ưu tiên |
|---|---|---|
| Nghiệp vụ gốc | Tenant, chứng từ, phiên bản, dòng, mã hàng, lô, sự kiện | DOCUMENT và phân hệ phát sinh, không sao chép sổ |
| Nghĩa vụ và hồ sơ | Tenant, loại việc, phạm vi ổn định, ngày/ca hoặc đợt, đối tượng, bước. Người giữ việc chung không nằm trong khóa | Workflow, entity_tasks, lịch sử phân công và hồ sơ ngoại lệ có quyền riêng |
| Lần kiểm và quyết định | Mã nghĩa vụ, revision, lịch và chính sách, mốc nguồn, chênh lệch, phụ thuộc, người và bằng chứng. Bản cũ được giữ | Cơ chế audit/evidence, tham chiếu dữ liệu nghiệp vụ. Tổng hợp chỉ là bản đọc có thể dựng lại |
| Tri thức và kiểm thử | Quy tắc bất biến, lỗi đã xác minh, mã test, phiên bản mã, run_id, kết quả | Failure Ledger, Business/Trust Silk và biên nhận test đã khử định danh |

Chỉ thêm dữ liệu mới sau khi đối chiếu migration và API đã có. Không sinh một hàng ký cho từng mã hàng mỗi ngày. Lưu theo mục đích kiểm và quyết định, giữ đủ căn cứ dựng lại lịch sử. Với số dư lớn dùng mốc nền, thay đổi và danh sách kiểm độc lập để không bỏ sót mã bằng 0.

## 4. Bộ nghiệm thu đề xuất

| Mã | Luật | Dữ liệu thử → kết quả phải có |
|---|---|---|
| AC01 | BA-01/02 | Hai lô thiếu 2 và thừa 2 → tổng đúng vẫn giữ hai sai lệch |
| AC02 | BA-02/03 | Một user có hai ánh xạ nhân sự cùng hiệu lực → chặn bước đòi hỏi định danh duy nhất và báo người quản trị |
| AC03 | BA-02/10 | Cùng mã kho và phiếu ở hai tenant → không lộ số, tệp hay chi tiết, không gộp nhầm |
| AC04 | BA-04 | Ca 22h–02h, mốc 04h → một ngày nghiệp vụ. Thay đổi mốc sau đó không đổi ngày đã ký |
| AC05 | BA-05 | 500 điểm mở nhưng chỉ 490 gửi → hiện 10 thiếu nguồn. Lịch nghỉ có lý do loại riêng |
| AC06 | BA-03/06 | Hai người cùng ghế nhận đồng thời → một chủ xử lý cho bước độc quyền, cả hai thao tác có kết quả rõ |
| AC07 | BA-06 | Người nhận nghỉ trước khi bàn giao → nghĩa vụ còn, chặn quyền cũ, quản lý nhìn thấy việc cần phân công |
| AC08 | BA-06 | Quá hạn và không tìm ra cấp tiếp nhận → cảnh báo unresolved, giữ hạn gốc, thử lại không nhân đôi hồ sơ |
| AC09 | BA-07 | 98/100, A bàn giao cho C → A xong bàn giao, 2 vẫn treo, không cho chốt sạch |
| AC10 | BA-07 | Thiếu người nhận hoặc lý do chuyển tiếp → chặn. Đủ căn cứ mới cho chốt có chuyển tiếp |
| AC11 | BA-08 | Đổi phiên bản sau khi ký → chữ ký cũ chỉ tham chiếu bản cũ. Tự duyệt trái điều kiện hoặc ghế hết hạn bị từ chối |
| AC12 | BA-08 | Bắt buộc ký số nhưng chỉ có SHUID hoặc bấm xác nhận → không báo đã ký số |
| AC13 | BA-09 | Hai lượt ký cùng phiên bản và yêu cầu gửi lại → một quyết định hiệu lực. Hai vai ký độc lập giữ hai bằng chứng |
| AC14 | BA-09 | Dữ liệu muộn ở điểm A → giữ bản cũ, kiểm lại đúng phụ thuộc A. Điểm B độc lập vẫn xanh, kỳ vẫn khóa |
| AC15 | BA-10 | 490 sạch, 3 chuyển tiếp, 4 chặn, 2 chờ, 1 kiểm lại → 10 theo dõi, 7 chưa chốt hiệu lực |
| AC16 | BA-10 | 1.001 việc mở trong một tenant, việc hợp lệ ở cuối → người được giao phải thấy đủ, kiểm cả phân trang và số đếm |
| AC17 | BA-11 | 100 phiếu thiếu được phản ánh đúng → 100 tình huống nghiệp vụ, không tự sinh 100 lỗi hoặc sợi |
| AC18 | BA-11 | Phần mềm tự xóa 2 khi qua ngày → tái hiện, liên kết lỗi với test hồi quy và quy tắc, không đưa phiếu thật vào repo |
| AC19 | BA-12 | PR thêm bước thiếu bộ phận, hạn hoặc ngoại lệ → phép kiểm chỉ ra trường thiếu, không báo sẵn sàng |
| AC20 | BA-01/05/10 | Thử 500, 700 và 10.000 điểm, nguồn về muộn, chốt đồng thời, phát lại → so với phép dựng lại độc lập và ghi chênh |

Chạy thêm L1-C18 đến L1-C26 cho Store Day, không thay bằng AC01–AC20. Phép kiểm tĩnh xác nhận cấu trúc khai báo, test tích hợp xác nhận dữ liệu và quyền, UAT xác nhận người sử dụng hoàn tất công việc. Chưa chạy phải ghi chưa đo.

### Bảng đo theo ngày

| Chỉ số | Cách tính | Mục tiêu đề xuất |
|---|---|---|
| Nhân viên có bàn đầy đủ | Người có đủ mọi bàn cần dùng / người phải trực theo lịch | 100% |
| Nghĩa vụ được phủ | Nghĩa vụ có bộ phận, vai, người đủ điều kiện và đầu mối / nghĩa vụ phải có theo lịch và sự kiện | 100% |
| Việc đến hạn chưa ai nhận | Đếm việc vượt hạn nhận chưa có người nhận hợp lệ | 0 |
| Chốt sai | Quyết định chốt khi còn điều kiện chặn, sai quyền hoặc dữ liệu cũ | 0 |
| Việc mất | Hồ sơ tồn hôm trước thiếu liên kết kết thúc hoặc tiếp tục hôm nay | 0 |
| Tỷ lệ sạch và tỷ lệ có quyết định | Tách riêng hai tử số, cùng mẫu số điểm dự kiến | Công bố cả hai, mẫu số thiếu ghi chưa đo |
| Tải kế toán trưởng | Số việc cần can thiệp, tuổi tồn, thời gian rà soát, số tái mở và lỗi phát hiện sau chốt | Lấy đường cơ sở trước khi đặt ngưỡng |
| Học từ lỗi | Lỗi đã xác minh có test hồi quy chạy đạt và liên kết quy tắc / lỗi đã xác minh cần phòng tái diễn | Công bố số tuyệt đối và phần chưa kiểm |

Đo áp lực chốt cuối ngày riêng với khả năng chịu tải. Ghi cấu hình, số người đồng thời, số việc mỗi tenant, p95/p99, trễ cập nhật quyền và số lệch so với tính lại. Chốt ngưỡng trước khi chạy, không lấy 10.000 dòng demo làm chứng nhận vận hành.

### Cách chấm BA-13 · Bản v1.1

Đây là thang đo đề xuất riêng cho việc kiểm chứng các quy tắc trách nhiệm. Khuôn 20 mục giữ thang đánh giá tài liệu riêng. Bản đề xuất trưởng thành ERP M1–M6 tiếp tục đòi hỏi các mốc liên tiếp từ đặc tả tới vận hành. Không cộng điểm giao PR, điểm tài liệu, độ trưởng thành ERP hay số sợi Silk vào điểm BA.

| Nhóm | Mỗi mục dưới đây tương ứng một ca, theo thứ tự mã | Điểm |
|---|---|---:|
| AC01–04 | Tách lô, định danh nhân sự, tách tenant, ngày kinh doanh | 4 × 5 |
| AC05–08 | Đủ nguồn, tranh nhận việc, nghỉ việc, chuyển cấp | 4 × 5 |
| AC09–12 | Bảo toàn chênh lệch, điều kiện chuyển tiếp, ký đúng bản, kiểm ký số | 4 × 5 |
| AC13–16 | Ký lặp, dữ liệu muộn, đối chiếu 500 điểm, hơn 1.000 việc | 4 × 5 |
| AC17–20 | Phân loại sự cố, hồi quy và học, kiểm PR, tải và tính đúng | 4 × 5 |

**Công thức.** Điểm xác minh = 5 × số ca đạt hợp lệ. Độ phủ thực thi = (số ca đạt có căn cứ + số ca lỗi có biên nhận thực thi hợp lệ) / 20. Điểm đạt và tỷ lệ đã chạy có thể khác nhau. Ví dụ đã chạy 20 ca, 19 đạt, 1 lỗi thì độ phủ chạy 100%, điểm 95/100, kết luận CHẶN.

| Trạng thái | Điều kiện | Điểm | Quyết định |
|---|---|---:|---|
| Đạt | Tất cả nhánh bắt buộc đúng, có biên nhận còn hiệu lực, người kiểm và căn cứ | 5 | Tính vào số đạt |
| Lỗi | Có ít nhất một nhánh sai, kể cả khi test được đánh dấu lỗi dự kiến | 0 | Chặn ngay, gắn chủ sửa và hạn |
| Chưa chạy hoặc thiếu căn cứ | Chưa có kết quả, bỏ qua, chưa xác minh, thiếu người kiểm hoặc thiếu bằng chứng | 0 | Chưa đủ, không được bỏ khỏi mẫu số |
| Hết hiệu lực | Mã, cấu hình, hợp đồng hoặc nguồn liên quan đã đổi và chưa có lần kiểm hợp lệ mới | 0 | Chạy lại ca chịu ảnh hưởng |

Trong bản tích hợp, mã bằng chứng phải dẫn được tới repo, SHA, môi trường, chính sách, thời gian, người kiểm, kết quả kỳ vọng/thực tế và phạm vi. Chỉ tái sử dụng bằng chứng nếu có căn cứ xác nhận các phụ thuộc liên quan còn nguyên. Ghi quyết định và mốc theo phiên bản, không sửa lịch sử để cải thiện điểm. Với AC20, duyệt ngưỡng tải trước khi đo, ghi riêng kết quả 500, 700, 10.000 điểm. Thiếu một quy mô không được tự tính đạt toàn ca.

**Cách sử dụng Excel.** TongHop hiển thị tổng, nhóm và điều kiện chặn. NghiemThu nhận trạng thái, mã biên nhận và người kiểm tại cột E–G. CuaHang có 500 dòng giả lập, lọc theo trạng thái, vùng và người phụ trách. Mỗi bản dùng cho một ngày và một phạm vi. Thay toàn bộ danh sách giả bằng danh sách lịch đã duyệt. Nếu chưa đủ nguồn vẫn phải giữ dòng của điểm, đặt Chặn và ghi lý do. Đối chiếu tập ID trước khi sử dụng. Mẫu chỉ kiểm đếm, trùng mã và trường bắt buộc, không tự truy cập GitHub, xác minh chữ ký, kiểm thời hạn của bằng chứng hoặc thay thế UAT. Người kiểm phải đặt trạng thái Hết hiệu lực khi cần. Không thay mẫu số bằng số điểm gửi dữ liệu.

### Quy tắc tính cho H.O và các cấp quản lý

| Kết quả | Công thức | Ví dụ 500 điểm |
|---|---|---:|
| Chốt sạch | Sạch / dự kiến | 490/500 = 98% |
| Chốt có hiệu lực | (Sạch + chuyển tiếp đúng điều kiện) / dự kiến | 493/500 = 98,6% |
| Cần theo dõi | Dự kiến − sạch | 10 |
| Chưa chốt hiệu lực | Bị chặn + chờ ký + cần kiểm lại | 4 + 2 + 1 = 7 |
| Đã chốt còn ngoại lệ | Chuyển tiếp có phê duyệt | 3 |

Tính trên điểm duy nhất. Nếu thiếu ID hoặc nguồn tổng hợp chưa về, giữ điểm ở nhóm chưa xác định và chặn kết luận sạch. Không có lịch đáng tin cậy thì trả chưa đo. Không trung bình cộng tỷ lệ của các vùng khác quy mô. Trạng thái xanh toàn đơn vị chỉ khi đủ mẫu, không có điểm cần theo dõi và dữ liệu đã kiểm. Tỷ lệ cao vẫn phải hiện người nhận từng ngoại lệ.

**Nhịp quản lý.** Đầu ca kiểm lịch, người trực và việc còn treo. Đến hạn nhận, điều phối việc chưa ai nhận. Đến giờ chốt, quản lý xử lý danh sách ngoại lệ theo mức độ và tuổi. Hôm sau đối chiếu việc chuyển tiếp. Báo cáo ngày sau giữ cả số ngày gốc và số đã xử lý đến hiện tại. Theo dõi tổng việc được giao, tỷ lệ đúng hạn, số quá hạn, số tái mở và lý do chờ bên khác theo phạm vi. Không phạt người báo lỗi hay thưởng số lượng lỗi ghi vào Failure Ledger.

## 5. Prompt giao Claude Code

Sao chép phần dưới cùng bản CANON. Khi chỉ có một repo được giao, thực hiện phần thuộc repo đó và lập bàn giao rõ cho phần còn lại.

> Triển khai Business Accountability & Daily Close theo BA-01–BA-13. Đọc AGENTS.md, CANON chung, chuẩn SPINE, IDENTITY, UIF, DOCUMENT, WORKFLOW, Silk Thread và các ADR thực tế. Xác nhận HEAD, phiên bản gói đã cài, các PR giữ chỗ và các quyết định còn mở. Không tự báo đã duyệt đặc tả. Kiểm tra SHUID trong nguồn có thẩm quyền, không tự suy ra chữ ký số từ ID.
>
> Trước khi viết, tra các năng lực cũ, Silk và Failure Ledger. Lập ma trận luật → hiện có → phần thiếu → repo → test → bằng chứng. Chọn một nguồn hợp đồng trong bizcity-platform, cập nhật phiên bản và tác động tới repo con theo quy trình. Tại open-silk, dùng W1–W6 và quy trình Core Admission. Tại open-ketoan, mở rộng khuôn nghiệp vụ, cấu hình H.O và hai hành trình nhận CK001 tại kho 106 và Store Day. Không nhân bản cơ chế quyền, chứng từ, giao việc hoặc ghi sổ.
>
> G0 công bố schema, ví dụ, fixture cùng test contract cho contributors. G1 cài gói thử trong app mẫu độc lập. G2 chỉ báo phát hành sau khi kiểm tra gói thật. G3 chỉ báo tiếp nhận khi có commit ghim bản và bằng chứng ứng dụng chạy. Làm tới phạm vi được giao, không xuất bản hoặc thay đổi môi trường thật khi chưa được ủy quyền.
>
> Viết test trước cho trường hợp chốt sai, mất việc, nhận lặp, hơn 1.000 việc, thiếu người, đổi phiên bản và dữ liệu muộn. Chạy AC01–AC20 theo phạm vi và bộ Store Day đang có. Cập nhật Failure Ledger cho lỗi phần mềm xác minh được. Liên kết Business Silk và Trust Silk theo chuẩn, không đưa dữ liệu thật lên repo. Báo SHA, file, lệnh chạy, kết quả, trạng thái từng cổng, phần chưa làm và trách nhiệm tiếp theo. Phân biệt kết quả giả lập với kết quả đo.

> Bổ sung BA-13 vào scoreboard hiện hữu. Tính điểm từng AC và từng nhóm, khóa mẫu số và chặn theo trạng thái. Xuất kết quả theo ngày và phiên bản kèm bằng chứng. Kiểm 19 đạt + 1 lỗi phải CHẶN, 19 đạt + 1 chưa chạy phải CHƯA ĐỦ, 20 đạt mới ĐẠT BỘ AC. Thử 500 dự kiến nhưng chỉ 490 gửi và ca trùng ID bù cho điểm bị thiếu. Không ghi điểm giả lập vào lịch sử thật.

## 6. Nguồn gốc và giới hạn rà soát

Các đường dẫn cố định theo phiên bản đã đọc. Một số tài liệu còn ở trạng thái đề xuất. Việc chưa tìm thấy SHUID trong phạm vi rà soát không chứng minh thuật ngữ này không tồn tại ở nơi khác.

- [1. Thứ bậc và thủ tục thay CANON](https://github.com/hoanganh8389/bizcity-platform/blob/2db6c17453e0e815c9fd3b1bedbcc9f7c3667fbf/docs/canon/README.md)
- [2. R-CANON-18 và ghi nợ employee, dòng 179–189](https://github.com/hoanganh8389/bizcity-platform/blob/2db6c17453e0e815c9fd3b1bedbcc9f7c3667fbf/docs/canon/BIZCITY-OPEN-CANON-v1.md)
- [3. Bản đồ chuẩn và các trục dùng chung](https://github.com/hoanganh8389/bizcity-platform/blob/2db6c17453e0e815c9fd3b1bedbcc9f7c3667fbf/docs/standard/README.md)
- [4. SPINE, dòng 30–38](https://github.com/hoanganh8389/bizcity-platform/blob/2db6c17453e0e815c9fd3b1bedbcc9f7c3667fbf/docs/standard/BIZCITY-SPINE-v1.md)
- [5. IDENTITY, vé và danh tính](https://github.com/hoanganh8389/bizcity-platform/blob/2db6c17453e0e815c9fd3b1bedbcc9f7c3667fbf/docs/standard/BIZCITY-IDENTITY-v1.md)
- [6. UIF và item_id](https://github.com/hoanganh8389/bizcity-platform/blob/2db6c17453e0e815c9fd3b1bedbcc9f7c3667fbf/docs/standard/BIZCITY-ITEM-LIFECYCLE-v1.md)
- [7. DOCUMENT, STD-DOC-8](https://github.com/hoanganh8389/bizcity-platform/blob/2db6c17453e0e815c9fd3b1bedbcc9f7c3667fbf/docs/standard/BIZCITY-DOCUMENT-v1.md)
- [8. WORKFLOW](https://github.com/hoanganh8389/bizcity-platform/blob/2db6c17453e0e815c9fd3b1bedbcc9f7c3667fbf/docs/standard/BIZCITY-WORKFLOW-v1.md)
- [9. Silk Thread §1b, dòng 30–38](https://github.com/hoanganh8389/bizcity-platform/blob/2db6c17453e0e815c9fd3b1bedbcc9f7c3667fbf/docs/standard/BIZCITY-SILK-THREAD-v1.md)
- [10. R-CORE-4, R-CORE-8, Core Admission](https://github.com/hoanganh8389/open-silk/blob/3df2524fcb611fae1aef85986f265416ae282efc/AGENTS.md)
- [11. ADR-0021, quyền khi ký và audit](https://github.com/hoanganh8389/open-silk/blob/3df2524fcb611fae1aef85986f265416ae282efc/docs/adr/ADR-0021-phan-quyen-chuoi.md)
- [12. ADR-0022, ghế và chuyển cấp](https://github.com/hoanganh8389/open-silk/blob/3df2524fcb611fae1aef85986f265416ae282efc/docs/adr/ADR-0022-viec-giao-cho-ghe.md)
- [13. L1-07, L1-08, L1-09 và L1-12](https://github.com/hoanganh8389/open-silk/blob/3df2524fcb611fae1aef85986f265416ae282efc/CHANGELOG.md)
- [14. Failure Ledger, quy cách ghi lỗi](https://github.com/hoanganh8389/open-silk/blob/3df2524fcb611fae1aef85986f265416ae282efc/docs/LOI-DA-GAP.md)
- [15. UIF và nguyên tắc vật phẩm](https://github.com/hoanganh8389/open-ketoan/blob/d195f26a62e1c0ba38ee1c89def54786154a0c01/AGENTS.md)
- [16. Luật ứng dụng, định danh và lịch sử](https://github.com/hoanganh8389/open-ketoan/blob/d195f26a62e1c0ba38ee1c89def54786154a0c01/docs/00-CANON.md)
- [17. Khuôn đặc tả 20 mục](https://github.com/hoanganh8389/open-ketoan/blob/d195f26a62e1c0ba38ee1c89def54786154a0c01/skills/business-specification/KHUON.md)
- [18. Ví dụ employee_id trong phân hệ nhân sự](https://github.com/hoanganh8389/open-ketoan/blob/d195f26a62e1c0ba38ee1c89def54786154a0c01/modules/nhan-su/api/store-nv.ts)
- [19. DOCUMENT §7–8 bản ứng dụng](https://github.com/hoanganh8389/open-ketoan/blob/d195f26a62e1c0ba38ee1c89def54786154a0c01/docs/contracts/BIZCITY-DOCUMENT-v1.md)
- [20. Store Day §6, quyền và mốc cắt](https://github.com/hoanganh8389/open-ketoan/blob/d195f26a62e1c0ba38ee1c89def54786154a0c01/docs/dac-ta-nghiep-vu/van-hanh-chuoi/STORE-DAY.md)
- [21. BL-30 và L1-C18 đến L1-C26](https://github.com/hoanganh8389/open-ketoan/blob/d195f26a62e1c0ba38ee1c89def54786154a0c01/docs/dac-ta-nghiep-vu/chia-viec/lane-1-hoanganh8389.md)
- [22. Trưởng thành ERP §6, đề xuất của contributor](https://github.com/hoanganh8389/open-ketoan/blob/d195f26a62e1c0ba38ee1c89def54786154a0c01/docs/dac-ta-nghiep-vu/van-hanh-chuoi/TRUONG-THANH-ERP.md)
