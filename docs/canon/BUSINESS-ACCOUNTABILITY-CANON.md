---
id: BIZCITY-CANON-BA-001
version: 1.1.0
status: adopted
proposed_date: 2026-12-21
adopted_date: 2026-12-21
scope: bizcity-platform
normative_on_adoption: true
owner: bizcity-platform
---

<!-- [2026-12-21 09:52 PM Johnny Chu - Chu Hoàng Anh] CANON-BA — chủ giao 2026-12-21; nguyên văn bản v1.1, phần bổ sung nằm ở mục cuối. -->
<!-- [2026-12-21 09:56 PM Johnny Chu - Chu Hoàng Anh] CANON-BA — chủ duyệt thành canon 2026-12-21; chốt nghĩa của "SHUID" ở mục 6 -->
> **Canon, chủ duyệt ngày 2026-12-21.** Thân tài liệu giữ nguyên văn bản giao, nên các chữ "dự thảo", "đề xuất" trong thân là của lúc giao. Mục 6 được ưu tiên khi khác thân. Phép kiểm chưa bật ở repo nào; mỗi repo bật trong PR của mình.

# Business Accountability & Daily Close
## Nguyên tắc trách nhiệm nghiệp vụ và chốt ngày

**Bizcity OpenSilk · Dự thảo CANON v1.1 · 21/12/2026**

Phạm vi áp dụng đề xuất là mọi ứng dụng ERP dùng OpenSilk, mọi nghiệp vụ do người, hệ thống hay AI tham gia. Chủ dự án đã xác định nguyên tắc quản trị. Các quy tắc chi tiết bên dưới là đề xuất để duyệt và tích hợp. Chưa có hiệu lực kiểm tự động trên các repo.

> Mọi nghiệp vụ trong ERP phải được định danh, phân công, kiểm soát, đối soát và xác nhận hoàn thành theo phạm vi trách nhiệm và thời gian được giao.

| Cam kết | Dấu hiệu kiểm chứng được |
|---|---|
| Ngày nào xong ngày đó | Tại giờ cắt, mọi nghĩa vụ đến hạn có kết quả, hoặc còn hiển thị rõ người xử lý, lý do và hạn |
| Người nào xong việc người đó | Biết bộ phận chịu trách nhiệm, người đang giữ việc, ai đã thực hiện và ai đã kiểm |
| Hàng nào chuẩn hàng đó | Truy được từng mặt hàng, đơn vị tính, lô hoặc serial. Không bù sai lô bằng tổng đúng |
| Chứng từ nào rõ chứng từ đó | Đi được từ kết quả đến đúng phiên bản, dòng và sự việc gốc |
| Đơn vị nào xong việc đơn vị đó | Mỗi nơi tự xác nhận trong phạm vi được giao. Một nơi lỗi không chặn nơi độc lập |
| Sai lệch nào cũng có người chịu trách nhiệm xử lý đến cùng | Hồ sơ còn mở đến khi kiểm lại đạt hoặc có quyết định xử lý cuối cùng hợp lệ |

**Phép thử dành cho H.O.** Nếu 500 cửa hàng phải hoạt động hôm nay, người quản lý phải bấm được từ 10 nơi chưa xong tới việc cụ thể, thời điểm trễ, người giữ và bước tiếp. 490 nơi đã xong vẫn có bằng chứng để kiểm tra. Nếu chỉ có dữ liệu của 490 nơi, hệ thống không được lấy 490 làm mẫu số.

## 1. Một nguyên tắc chung, một nơi công bố

Đề nghị đặt bản chuẩn tại `bizcity-platform/docs/canon/`, cập nhật phiên bản và bảng tác động tới các repo. Bản đồ chuẩn trong `docs/standard/` chứa hợp đồng và phép kiểm. OpenSilk cung cấp cơ chế dùng chung. Các ứng dụng trỏ tới cùng phiên bản, khai báo nghiệp vụ của mình và xuất trình kết quả kiểm. Quy tắc này theo thứ bậc của [bộ CANON chung](https://github.com/hoanganh8389/bizcity-platform/blob/2db6c17453e0e815c9fd3b1bedbcc9f7c3667fbf/docs/canon/README.md).

Các mã BA-01 đến BA-13 là mã tham chiếu trong dự thảo. Khi nhập vào bộ chuẩn, đối chiếu mã hiện hữu trước khi đăng ký. Các tên trường minh họa mô tả dữ liệu cần giải thích, không áp đặt schema vật lý mới.

### BA-01 · Chia đến bước có thể chịu trách nhiệm

Tách một bước khi thay đổi bộ phận chịu trách nhiệm, quyền quyết định, hạn, đối tượng cần xử lý riêng, điều kiện hoàn thành hoặc bằng chứng. Nếu chỉ đổi cách xem thì dùng bộ lọc hoặc báo cáo. Một chuyến hàng có thể có hai đầu chịu trách nhiệm và nhiều lượt nhận. Một phát hiện có thể được nhiều người cùng nhìn thấy mà chỉ có một hồ sơ gốc.

Phân biệt ba quan hệ. Cây tổ chức cho biết người nào có quyền tại đâu. Phụ thuộc nghiệp vụ cho biết việc nào phải xong trước việc nào. Lịch sử phân công cho biết ai đã nhận và hành động tại từng thời điểm. Không dùng quan hệ cấp trên để tự động cấp quyền ký thay.

| Phải tách | Chỉ cần một nghĩa vụ chung |
|---|---|
| Kho xuất giao hàng, kho nhận kiểm đếm, quản lý quyết định xử lý thiếu | Nhiều người cùng đủ quyền nhận một bước trong cùng ca |
| Hai lô cần cách xử lý độc lập | Cùng một phiếu được xem từ danh sách vùng và cửa hàng |
| Hai thu ngân phải tự xác nhận tiền quầy riêng | Một hệ thống chạy lại sau mất kết nối |
| Hai ngày có hai nghĩa vụ kiểm kê theo lịch | Một ngoại lệ hôm trước chưa xử lý và tiếp tục hiện hôm nay |

### BA-02 · Năm chiều định danh bắt buộc

Năm chiều là năm câu hỏi quản trị đặt lên các định danh sẵn có trong SPINE. Chúng không tạo thêm năm hệ mã. Mỗi bước phải ghi được thông tin dưới đây hoặc chỉ rõ lý do hợp lệ khi chưa có đối tượng.

| Chiều | Phải biết | Tại nơi phát sinh | Khi qua ứng dụng khác |
|---|---|---|---|
| WHO · Ai | Bộ phận, vai, người trực, người nhận, người làm, người ký | `user_id`, liên kết `employee_id` theo hiệu lực, mã phân công, ủy quyền, thời điểm | Dùng `sub` theo IDENTITY nếu đã liên kết và có quyền. Tài khoản cục bộ chưa có sub không tự tạo danh tính liên hệ |
| WHERE · Ở đâu | Biên dữ liệu và vị trí thực hiện | `tenant_id`, nút tổ chức, chi nhánh, kho, quầy, hai phía nếu có | `site` khi cần, mã `tenant`, `branch_code` và tham chiếu kho theo hợp đồng. Không gửi khóa số nội bộ để ghép đơn vị |
| WHEN · Khi nào | Ngày chịu trách nhiệm, ca/đợt, hạn nhận và hạn xong | Ngày kinh doanh, múi giờ, cửa sổ, giờ cắt, mốc xảy ra, mốc nhận, mốc ký | Thời điểm có múi giờ, ngày nghiệp vụ và phiên bản lịch đã áp dụng |
| WHAT · Đối tượng gì | Hàng, tiền, công nợ, người, nguồn hoặc dịch vụ | Hàng dùng `item_id` bất biến, SKU tại ngày, lô/serial, lượng gốc và quy đổi. Tiền dùng quỹ/tài khoản, kênh, loại tiền và giao dịch | UIF theo vòng đời vật phẩm, SPINE theo định danh tương ứng. Mã hiển thị có thể đổi |
| DOCUMENT · Căn cứ nào | Chứng từ, dòng, phiên bản, sự việc nguồn | `document_id` nếu ứng dụng có, `doc_ref`, phiên bản, `content_hash`, dòng gốc và liên kết | Chuẩn DOCUMENT dùng `doc_ref` bất biến + phiên bản + dấu nội dung, kèm tham chiếu dòng/sự kiện |

Trong phạm vi tài liệu, “UDF” là cách gọi của yêu cầu về khung chứng từ. Khi triển khai phải ánh xạ sang DOCUMENT và WORKFLOW hiện hữu. UIF ở đây là **Universal Item Framework**. Giao diện sử dụng Web Shell, UI Kit và View.

**Khi chưa có phiếu.** Một điểm phải nộp báo cáo lúc 10h nhưng không gửi vẫn tạo nghĩa vụ từ lịch, có tham chiếu nguồn dự kiến, lý do thiếu và trạng thái chờ chứng từ. Gắn chứng từ thật khi đến. Không tạo phiếu giả để đủ trường. Nghiệp vụ không liên quan hàng hóa dùng đối tượng thực của nó.

### BA-03 · Quyền và nghĩa vụ được kiểm riêng

- H.O hoặc quản lý được ủy quyền xác định bộ phận chủ trì, vai thực hiện, đầu mối chịu trách nhiệm cuối, vai kiểm độc lập nếu cần, người thay và tuyến chuyển cấp. Mỗi bước có đúng một đầu mối chịu trách nhiệm cuối tại một thời điểm, dù có nhiều người phối hợp.
- Giao vào ghế cho phép tập người đủ quyền nhìn việc. Phải phân biệt người có thể nhận và người thực sự đã nhận. Đến hạn nhận, nếu chưa có ai nhận, chỉ rõ người điều phối và cảnh báo. Không nhận thay bằng tài khoản chung.
- Giữ bằng chứng liên kết tài khoản với nhân sự và phân công lúc thực hiện. Mã nhân sự và mã tài khoản là hai không gian định danh khác nhau. Không ghép theo tên. Không có liên kết hợp lệ thì chặn bước bắt buộc xác nhận nhân sự, đưa về quản lý cấu hình. Tài khoản hệ thống có mã tác nhân và chủ sở hữu quy tắc, không mượn định danh nhân viên.
- Mỗi thao tác ghi chọn đúng một ghế còn hiệu lực. Tái xét quyền trên tài nguyên thực, từng phía, hạn mức và điều kiện tách nhiệm. Người được giao việc chưa đương nhiên có quyền duyệt. Người xử lý sai lệch chưa đương nhiên là người gây ra sai lệch.

### BA-04 · Ngày kinh doanh và thời hạn

Mỗi điểm có lịch hiệu lực, múi giờ và giờ cắt. Cửa sổ lấy từ đầu ngày nghiệp vụ đến trước đầu ngày kế tiếp. Mỗi bước có hạn riêng theo giờ hoặc độ lệch so với sự kiện. Ví dụ mốc cắt 04h, hạn nhận hàng 10h, hạn xác minh 12h. Các hạn ví dụ không phải mặc định chung cho chuỗi.

Ngày D có thể kết thúc lúc 04h của D+1. Việc phải xong lúc 10h ngày D vẫn quá hạn ngay sau mốc đó. Qua ca, ngày nghỉ, chuyển vùng hoặc giao lại không xóa hạn gốc. Mọi thay đổi hạn phải có lý do, người duyệt và lịch sử. Nghiệp vụ theo tuần/tháng chỉ sinh lượt chốt theo lịch của mình, nhưng việc quá hạn phải hiện trên bàn mỗi ngày.

### BA-05 · Sinh đủ việc trước khi đánh giá

H.O khai báo đơn vị phải hoạt động, ca, quầy, nguồn, vai trực và trách nhiệm bắt buộc. Đầu ngày sinh các việc theo lịch, trong ngày sinh thêm theo sự kiện. Lặp cùng một tín hiệu không sinh việc trùng. Danh sách kỳ vọng phải độc lập với giao dịch đã tới, người đã đăng nhập và các ghế đã cấp.

Kiểm ngay khi mở đơn vị hoặc thay cây. Thiếu mẫu, thiếu người, xung đột tự duyệt, thiếu nguồn hay tuyến chuyển cấp phải xuất hiện trên bàn quản trị. Không dùng trạng thái “hết việc” cho lỗi nguồn hoặc thiếu phân công. Đơn vị nghỉ có lịch phải có căn cứ loại khỏi mẫu số.

### BA-06 · Bàn giao và chuyển cấp

Khi bàn giao, ghi rõ bên giao, người nhận, việc còn lại, số liệu, bằng chứng, hạn và lúc nhận. Chỉ chuyển trách nhiệm khi người đủ quyền nhận hoặc có quyết định điều phối thay thế đúng thẩm quyền. Nếu người cũ mất quyền, không mở lại quyền cho họ. Đầu mối quản lý tiếp quản trách nhiệm điều phối cho đến khi có người nhận.

Quá hạn thì thông báo vai đã cấu hình, theo dõi thời điểm nhận và tiếp tục cảnh báo khi không giải quyết. Không tìm thấy ai phải hiện thành việc thiếu người có chủ quản trị. Chuyển cấp không tự đóng hồ sơ, không thay thế việc kiểm lại và không cấp thêm quyền ký nghiệp vụ.

### BA-07 · Chốt riêng từng kết quả

| Câu hỏi | Kết quả minh họa |
|---|---|
| Nguồn đã đủ? | Đủ, thiếu, chưa xác định, không áp dụng có căn cứ |
| Dữ liệu đã kiểm? | Khớp, lệch, chưa đến hạn, chưa kiểm |
| Ai đã làm xong bước của mình? | Chưa nhận, đang làm, đã làm, đã bàn giao được nhận |
| Đơn vị có được đóng ngày? | Mở, bị chặn, chờ ký, chốt sạch, chốt có chuyển tiếp, cần kiểm lại |

**Chốt sạch** đòi hỏi mẫu số đã xác định, đủ nguồn bắt buộc, các kiểm tra bắt buộc đạt, phụ thuộc bắt buộc hoàn tất, hết ngoại lệ liên quan và có đủ quyết định theo thẩm quyền. Nếu chính sách yêu cầu người ký, máy chỉ được báo sẵn sàng. Kiểm tự động có thể kết thúc bước máy được phép thực hiện với bằng chứng tác nhân hệ thống.

**Chốt có chuyển tiếp** chỉ khi toàn bộ phần còn mở được phép chuyển, có lý do, người đủ quyền chấp thuận, người tiếp nhận, hạn mới và liên kết tới việc gốc. Giữ riêng nhóm này trên dashboard. Thiếu điều kiện bắt buộc thì chặn. Điểm không liên quan được chốt độc lập.

Kết ca, hoàn tất bước cá nhân, xác nhận biến động kho, đóng ngày cửa hàng và khóa kỳ kế toán có thẩm quyền riêng. Cấp trên có thể hoàn tất việc rà soát của mình trong khi một điểm còn đỏ. Không được biến điểm đó thành xanh.

### BA-08 · Người xác nhận, chữ ký và SHUID

Phải tách bốn loại bằng chứng khi hiển thị và khi truy xuất.

| Bằng chứng | Giải thích được gì |
|---|---|
| Phiên đăng nhập | Tài khoản hoặc tác nhân nào gửi yêu cầu |
| Quyết định phân quyền | Vì sao tài khoản được phép hay bị từ chối ở bước này, theo phân công nào |
| Ký theo vai của DOCUMENT | Ai xác nhận đúng phiên bản nào với vai gì. Thay phiên bản thì chữ ký trước không xác nhận bản mới |
| Chữ ký số được xác minh | Chỉ được hiển thị khi có cơ chế ký số được duyệt, kết quả xác minh và liên kết tới nội dung đã ký |

SHUID trong yêu cầu chưa có định nghĩa xác minh được tại các nguồn đã rà. Không tự mở rộng tên, tự sinh mã thay thế hay lấy `sub`, `user_id` hoặc `content_hash` làm bằng chứng ký số. Trước khi áp dụng cần xác nhận nơi cấp, chủ thể được đại diện, phạm vi duy nhất, liên kết nhân sự, cách xác minh và xử lý thu hồi. Nếu SHUID là định danh thì lưu trong ánh xạ danh tính. Nếu là tham chiếu tới giao dịch ký thì liên kết biên nhận của nhà cung cấp với phiên bản nội dung.

Với bước bắt buộc ký số, thiếu nhà cung cấp hoặc thiếu xác minh thì giữ trạng thái chờ hoặc chặn. Không hạ yêu cầu xuống thao tác bấm nút. Dù chỉ cần xác nhận nội bộ vẫn phải lưu người, ghế, đối tượng, nội dung, phiên bản, thời điểm và căn cứ. Không dùng tài khoản AI để ký thay người.

### BA-09 · Chốt có phiên bản và đánh giá lại

Lưu kết quả tại lúc ký cùng phiên bản quy tắc, lịch, phạm vi, mốc dữ liệu, danh sách ngoại lệ và liên kết bằng chứng. Kiểm lại quyền và phiên bản ngay lúc ghi. Hai người ký cùng một quyết định không tạo hai bản hiệu lực. Các chữ ký độc lập do chính sách yêu cầu vẫn phải giữ đủ từng vai.

Khi dữ liệu thay đổi, giữ bản đã ký và đánh dấu các kết quả phụ thuộc cần kiểm lại. Phân biệt “đã biết khi ký” với “đã biết hiện nay”. Việc mở lại cần quyền, lý do và dấu vết. Không tự mở kỳ, sửa chứng từ, sửa sổ hoặc hủy đơn đã gửi. Quyền truy cập lịch sử xét theo hiện tại. Tổ chức, người và chính sách dùng để giải thích lịch sử lấy đúng mốc cũ.

### BA-10 · Đối soát từng cấp và toàn chuỗi

Không bù chênh giữa người, quầy, phương thức, mã hàng, lô hay đơn vị khi xét có lỗi. Ví dụ +200.000 và −200.000 đồng là hai phát hiện với tổng trị tuyệt đối 400.000 đồng. Số ròng bằng 0 vẫn phải giải quyết cả hai.

H.O xem tập đơn vị được phép, gom theo điểm duy nhất và giữ phần phát sinh trực tiếp tại mỗi cấp. Tổng hợp nhiều tenant chỉ qua đường chia sẻ được ủy quyền, có mốc nhận và độ đủ từng nguồn. Quyền quản lý vùng không mặc nhiên mở mọi bộ sổ. Tổng, danh sách, tệp, API, MCP và màn chi tiết cùng tuân thủ phạm vi và che trường. Không ký toàn phạm vi dựa trên một lát dữ liệu bị giới hạn.

### BA-11 · Ngoại lệ, Failure Ledger và Silk

**Quy tắc quyết định cho CK001.** Phiếu ghi nhận đúng 98/100 thì lưu đủ 98, 100 và phần còn lại 2 ở dữ liệu nghiệp vụ, kể cả khi không có lỗi phần mềm. Khi chưa đến hạn có thể vẫn là hàng đang đi. Nếu quá hạn hoặc xác nhận thực nhận thiếu, mở hồ sơ xử lý có người nhận. Không ghi mỗi lần nhận thiếu thành lỗi của framework.

| Tình huống | Lưu ở đâu | Điều kiện chuyển sang tri thức dùng chung |
|---|---|---|
| Nhận 98/100, 2 đang đi hợp lệ | Phiếu nhận, dòng lô, số đang đi, căn cứ đối soát trong tenant | Chưa có lỗi. Có thể dùng tình huống giả lập làm ca chuẩn |
| Quá hạn còn 2, đã giao quản lý | Hồ sơ ngoại lệ, việc, hạn, đối thoại, bằng chứng và lịch sử riêng tư | Rà nguyên nhân. Nếu có bài học quy trình tái dùng, cập nhật quy tắc sau duyệt |
| Hệ thống báo đủ 100, làm mất 2 khi đổi ngày hoặc tính hai lần | Vẫn giữ hồ sơ vận hành. Ghi thêm lỗi đã tái hiện vào Failure Ledger của repo chịu trách nhiệm | Ghi triệu chứng, nguyên nhân khi biết, cách phòng, test và PR. Không chờ sửa xong mới mở lỗi |
| Test dùng phiếu giả lập bắt được lỗi | Biên nhận chạy test, mã ca, commit, kết quả, phạm vi | Business Silk nêu quy tắc. Trust Silk liên kết thuộc tính và bằng chứng. Ưu tiên cập nhật sợi đã có |

One Silk có Business Silk và Trust Silk. Failure Ledger giữ mã bài học riêng. Ghi liên kết một lần ở mục `Lỗi đã biết` theo chuẩn Silk Thread. Với Trust Silk sinh từ catalog, sửa qua `property_refs`. Không đưa tên nhân viên, bill, mã giao dịch thật, sao kê hay nội dung phiếu thật lên repo công khai. Chỉ dùng dữ liệu mô phỏng hoặc đã khử định danh được phép chia sẻ. Biên nhận giao dịch và biên nhận chạy test là hai loại khác nhau.

### BA-12 · Điều kiện tiếp nhận nghiệp vụ mới

Mỗi nghiệp vụ mới hoặc thay đổi bước có trách nhiệm phải có bảng bước, năm chiều định danh, thời hạn, nguồn dự kiến, quy tắc kiểm, người kế tiếp và ca từ chối. Tài liệu, mã, UI và test phải trỏ về cùng bước. Thiếu khai báo bắt buộc hoặc có ca chặn chưa đạt thì chưa công bố sẵn sàng. Với mã cũ lập danh mục thiếu, chủ sửa và thời hạn. Không tự đánh dấu đạt vì chưa đo.

## 2. Ca xuyên suốt CK001 · Kho 106, Nghệ An

Dữ liệu minh họa. Ngày kinh doanh 21/12/2026, múi giờ Việt Nam. Kho nhận chỉ có quyền tại phía nhận. Chính sách ví dụ cho phép chuyển tiếp sai lệch có người nhận và phê duyệt.

| Thời điểm | Bộ phận và người | Hành động và bằng chứng | Trạng thái còn lại |
|---|---|---|---|
| 08h00 | Kho xuất · người giao | Giao 100 đơn vị SKU001 lô L02, gắn CK001, dòng 01, bản 3 | Cần nhận trước 10h |
| 09h42 | Kho 106 · Nguyễn Văn A, user U17, nhân sự E42, ghế G7 | Đếm và xác nhận 98, lưu phiếu nhận, cùng item_id và lô | Đã nhận 98, 2 chưa được giải thích. Không báo đủ |
| 10h01 | Quản lý kho trực · B | Quá hạn, mở một hồ sơ đối chiếu. B nhận lúc 10h05, giao A đếm lại và kho xuất đưa chứng cứ | Hai việc phối hợp, một hồ sơ gốc. Hạn kiểm 12h |
| 12h00 | B và cấp quản lý theo lịch | Chưa có kết luận thì báo quá hạn, ghi việc đang chờ ai, giữ hạn gốc | Chưa được chốt sạch |
| Cuối ca | A và người nhận ca C | C xác nhận nhận bàn giao. B vẫn là đầu mối hồ sơ | A xong ca. Hai đơn vị vẫn hiện ở kho |
| Cuối ngày D | Người duyệt được giao | Duyệt chuyển tiếp nếu đủ điều kiện, ghi hạn mới và căn cứ. Thiếu căn cứ thì chặn | Kho D hiện chốt có chuyển tiếp hoặc bị chặn |
| D+1 | C và B | Nhận thêm 2 có phiếu liên kết. B kiểm lại lô và số lượng | Hết treo, đóng hồ sơ sau kiểm. Lịch sử D vẫn nguyên |

Điểm đối chiếu bắt buộc là 100 = 98 + 2 ở D và 100 = 98 + 2 + 0 treo sau khi nhận bù. Nếu xác minh mất hàng, phải dùng quy trình xử lý hao hụt riêng trước khi giảm số treo. Không lập phiếu nhận khống. Nếu kho xuất và kho nhận khác tenant, mỗi bên giữ chứng từ và phân quyền riêng, liên kết qua tham chiếu trao đổi được phép.

## 3. H.O quản lý theo ngoại lệ · 500 điểm đến 10.000 điểm

Ví dụ 500 điểm theo lịch. “Sạch” dưới đây đã đáp ứng cả yêu cầu ký của từng quy trình.

| Mốc | Sạch | Có chuyển tiếp | Chặn | Chờ ký | Cần kiểm lại | Tổng |
|---|---:|---:|---:|---:|---:|---:|
| Đợt đầu | 450 | 0 | 30 | 15 | 5 | 500 |
| Sau khi các nhóm xử lý | 490 | 3 | 4 | 2 | 1 | 500 |
| Khi đủ căn cứ kết thúc toàn bộ trong ngày | 500 | 0 | 0 | 0 | 0 | 500 |

Mốc cuối là kịch bản có điều kiện. Không thay bản đã ký trong quá khứ để tạo tỷ lệ 100%. Ở mốc giữa, trang đầu cần hiện **490/500 sạch · 10 cần theo dõi · trong đó 7 chưa có quyết định chốt hiệu lực và 3 đã chuyển tiếp**. Tỷ lệ sạch 98%, tỷ lệ đã chốt có hiệu lực 98,6%. Nhóm nguyên nhân có thể chồng nhau, tổng điểm thì không.

| Người mở bàn | Thông tin cần thấy trước | Bước trực tiếp |
|---|---|---|
| Thu ngân | Ca, tiền thực nộp, chênh theo kênh, giờ phải xong | Mở đúng giao dịch, giải trình và nộp chứng cứ |
| Thủ kho | Hàng còn treo theo lô, tuổi, hạn nhận, phiếu gốc | Đếm lại, xác nhận, lập biên bản, bàn giao |
| Leader vùng | Điểm trễ, thiếu người, nguồn chưa về và người đang giữ | Phân công hoặc điều phối trong thẩm quyền |
| Kế toán chi nhánh | Chứng từ và sổ chưa khớp, sai lệch hai bên | Kiểm liên kết, yêu cầu sửa chứng từ đúng quy trình |
| Kế toán trưởng | Rủi ro vượt hạn mức, việc không người nhận, đề nghị mở lại và điểm thiếu nguồn | Quyết định ngoại lệ thuộc thẩm quyền, truy vết hoặc lấy mẫu |

Cần đo thực tế liệu có giảm tải cho kế toán trưởng qua số hồ sơ phải chuyển lên, thời gian rà soát, tỷ lệ bị trả lại và số lỗi lọt sau chốt. Không lấy việc giảm số cảnh báo làm thành tích nếu tăng việc bỏ sót.

## 4. Áp dụng ngoài cửa hàng

| Luồng | Hạt trách nhiệm | Điều kiện kết thúc |
|---|---|---|
| Mua hàng | Người mua × chi nhánh × đợt × dòng nhu cầu | Có quyết định và căn cứ tại thời điểm duyệt. PO và nhận hàng có bước riêng |
| Tồn kho | Kho × ngày × mã/lô phát sinh hoặc phải kiểm | Tồn đầu, biến động, cuối và phần chờ có thể giải thích. Giá vốn và kiểm đếm tách riêng |
| Công nợ | Đơn vị × đối tác × khoản đến hạn | Khớp hoặc có hồ sơ đang xử lý đúng hạn, không xóa tuổi nợ |
| Nhân sự | Phòng ban × ca × nhân viên | Có kết quả xác nhận công hoặc việc xác minh có chủ, hạn và quyền truy cập riêng |
| CRM và dịch vụ | Đội phụ trách × cam kết với khách × hạn | Có bằng chứng xử lý hoặc chuyển tiếp được nhận. Không buộc có SKU |
| Sản xuất | Lệnh × công đoạn × lô × ca | Lượng vào, ra, dở dang và hao hụt có căn cứ, người xác nhận rõ ràng |

**Tiêu chí cuối cùng.** Từ bất kỳ số nào có vấn đề, người có quyền phải truy được đến đơn vị, ngày, đối tượng, chứng từ hoặc nguồn còn thiếu, người có trách nhiệm, bước tiếp theo và bằng chứng. Từ mỗi người và đơn vị phải truy ngược được mọi việc chưa kết thúc, kể cả việc tồn từ ngày trước.

## 5. BA-13 · Chấm điểm và trách nhiệm công bố

**Bổ sung v1.1.** Đề xuất dùng hai bảng độc lập. Một bảng đo mức kiểm chứng của BA-01 đến BA-12. Bảng kia phản ánh trạng thái thực tế của từng ngày nghiệp vụ. BA-13 quy định cách đo, không tự cộng thêm điểm cho việc lập báo cáo.

| Nhóm nghiệm thu | Ca | Điểm tối đa |
|---|---|---:|
| Định danh, biên dữ liệu, ngày và ca | AC01–04 | 20 |
| Nguồn dự kiến, người nhận, đổi người và chuyển cấp | AC05–08 | 20 |
| Điều kiện chốt, bàn giao, thẩm quyền và ký | AC09–12 | 20 |
| Phiên bản, dữ liệu muộn, tổng hợp và độ phủ việc | AC13–16 | 20 |
| Failure Ledger, Silk, quy định PR và thử quy mô | AC17–20 | 20 |
| **Tổng** | **20 ca** | **100** |

- Mỗi ca đạt có bằng chứng còn hiệu lực và người kiểm được 5 điểm. Lỗi, chưa chạy, hết hiệu lực hoặc thiếu căn cứ được 0 điểm xác minh. Phải hiển thị riêng từng lý do. Điểm bằng 0 khi chưa chạy chỉ có nghĩa chưa chứng minh được ca nào.
- Có bất cứ ca lỗi nào thì chặn. Nếu không lỗi nhưng thiếu bằng chứng thì chưa đủ. Đủ 20/20 mới đạt bộ kiểm BA. Không dùng ngưỡng 80 hoặc 95 điểm để bỏ qua ca lỗi. Muốn đổi phạm vi phải duyệt một phiên bản bộ kiểm riêng, không tự giảm mẫu số.
- Báo cáo vận hành phải nêu số sạch, số chốt có chuyển tiếp, số bị chặn, số chờ ký, số cần kiểm lại và số chưa có trạng thái. Phải đối chiếu từng ID với lịch và phạm vi được giao trước khi công bố kết quả.
- Mỗi kết quả có ngày hoặc phiên bản, phạm vi, mốc dữ liệu, chủ báo cáo, nguồn và liên kết giải thích. Người được giao điều phối xử lý điểm đỏ. Người kiểm chịu trách nhiệm về bằng chứng nghiệm thu. Không dùng điểm đơn vị để mặc định quy lỗi cho người phát hiện sai lệch.

Thang điểm chi tiết, cách tính và bộ thử nằm trong OPENSILK-DAILY-CLOSE-IMPLEMENTATION-AND-PROMPT-v1.1.md. File OpenSilk-BA-Daily-Close-Scoreboard.xlsx là mẫu theo dõi 500 điểm, không phải số liệu thực tế của hệ thống.

## 6. Bổ sung của nền tảng: khớp với thứ đang có

| Trong bản giao | Ở repo |
|---|---|
| Phép kiểm và thang điểm BA-13 | [`bizcity_accountability@1`](../standard/BIZCITY-ACCOUNTABILITY-v1.md), `tools/accountability-check.mjs` |
| OPENSILK-DAILY-CLOSE-IMPLEMENTATION-AND-PROMPT-v1.1.md | [bản lưu trong PHASE-011](../phases/PHASE-011-BUSINESS-ACCOUNTABILITY/20-HUONG-DAN-TICH-HOP.md) |
| Ghế, việc, kiểm, ký, độ phủ | `opensilk_workspace@1` (open-silk ADR-0024) |
| Hồ sơ lỗi | [Failure Ledger](FAILURE-LEDGER-CANON.md) |

### "SHUID" nghĩa là gì

Chủ xác nhận ngày 2026-12-21: "SHUID" là viết nhầm. Ý đúng là **mỗi lần xác nhận phải có một định danh duy nhất, dạng băm như ký số**. Đọc mọi chỗ "SHUID" trong thân theo nghĩa này; đoạn "chưa có định nghĩa" ở BA-08 không còn áp dụng.

Định danh đó là **mã xác nhận**: `hash` trong biên nhận [EVIDENCE](../standard/BIZCITY-EVIDENCE-v1.md) của chính hành động ký, đi cùng `evidenceId`. Mã được tính từ mọi trường của bản ghi và mã của bản ghi liền trước trong cùng đơn vị, nên mỗi lần ký một mã, và sửa bản ghi thì mã không còn khớp. Không đặt thêm mã mới.

Mã xác nhận chứng minh bản ghi không bị sửa. Nó **không phải chữ ký số**, vì máy chủ tính ra mà không dùng khoá riêng của người ký. Màn hình ghi "đã xác nhận" kèm mã, không ghi "đã ký số" (BA-08, AC12).

**Repo nào phải sửa gì:** open-silk vá bảy chỗ hở BA-C1…BA-C7 (BA-C1…BA-C3 đã xong ở open-silk #890 <!-- [2026-12-21 11:16 PM Johnny Chu - Chu Hoàng Anh] BA-1 -->); open-ketoan bổ sung khuôn 20 mục và nối Store Day. Danh sách và câu hỏi còn mở ở [PHASE-011](../phases/PHASE-011-BUSINESS-ACCOUNTABILITY/README.md).
