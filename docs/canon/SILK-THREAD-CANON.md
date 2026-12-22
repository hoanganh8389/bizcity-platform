# Silk Thread Canon — One Business Intent. One Silk Thread.

<!-- [2026-12-13 04:56 PM Johnny Chu - Chu Hoàng Anh] MAT-11 — canon nguyên tắc Silk Thread, đề xuất theo đề bài của chủ 2026-12-13. -->

> **Trạng thái:** chủ đồng ý định hướng 2026-12-13 (Less Rediscovery, Native Silk, README, theo dõi theo ngày); chi tiết kỹ thuật còn là nháp. <!-- [2026-12-13 06:38 PM Johnny Chu - Chu Hoàng Anh] MAT-11 --> Phần cơ học ở [`bizcity_silk_thread@1`](../standard/BIZCITY-SILK-THREAD-v1.md). Canon này không nới [BIZCITY OPEN CANON](BIZCITY-OPEN-CANON-v1.md) hay [Lean Dual Trust](LEAN-DUAL-TRUST-CANON.md).

**Less Rebuilding. Less Rewriting. Less Rediscovery.** Framework lo phần không phải dựng lại, thư viện lo phần không phải viết lại, Silk Thread lo phần không phải tìm hiểu lại.

**Mục tiêu:** càng nhiều người vibe coding trên OpenSilk, hệ sinh thái càng giàu tri thức nghiệp vụ; AI càng ít phải nghiên cứu lại, làm lại và mắc lại lỗi đã giải. Đây là mục tiêu, chưa phải kết quả đo được.

## Silk là kinh nghiệm thực tế chuyển giao được <!-- [2026-12-19 05:58 PM Johnny Chu - Chu Hoàng Anh] EXP — chủ chốt 2026-12-19: Silk là kinh nghiệm thực tế chuyển giao được (lớp kinh nghiệm); không thêm loại Silk, schema, index, engine hay runtime -->

**AI có trí thông minh. Silks trao cho AI kinh nghiệm.** Mô hình AI suy luận được và biết nhiều từ dữ liệu huấn luyện, nhưng không mặc nhiên có kinh nghiệm trực tiếp của người đã triển khai, vận hành, xử lý ngoại lệ, sửa lỗi và nghiệm thu phần mềm doanh nghiệp. Silk đóng gói phần kinh nghiệm **có căn cứ** đó thành tài sản dùng lại được. Đây là ý nghĩa kỹ thuật của câu định vị bên opensilk-growth (`brand/messaging.json › silkExperience`); chữ marketing ở đó, luật ở đây.

| Luật | Nghĩa |
|---|---|
| **Hai loại, không thêm loại thứ ba** | **Business Silk** (quy tắc nghiệp vụ, quyết định, ngoại lệ) và **Trust Silk** (bài học kỹ thuật, lỗi, bất biến, kiểm chứng), phân biệt bằng `kind: business \| trust` ([chuẩn §3b](../standard/BIZCITY-SILK-THREAD-v1.md)). Kinh nghiệm là bản chất của cả hai. Không có "Experience Silk", không thêm schema, index, engine hay runtime chỉ vì định vị. Trong [Open Neuralese](../standard/OPEN-NEURALESE-v1.md) `trust-silk` vẫn là hồ sơ con của họ Silk, bảy loại tài sản giữ nguyên. |
| **Nguồn có thẩm quyền ở repo gốc** | `docs/silk/<id>.silk.md` ở repo nghiệp vụ hoặc lõi, có `id`, `version`, `commit`, dẫn chiếu quy tắc và bằng chứng, nguồn gốc (`origin: native \| retrospective`, `contributors`) và đồng ý chia sẻ (`sharing`). Open BA (tên cũ Open Library) <!-- [2026-12-22 01:45 PM Johnny Chu - Chu Hoàng Anh] OPEN-BA — chủ 2026-12-22: Open Library đổi tên hiển thị thành Open BA (Open Business Analysis), repo hoanganh8389/open-ba; tên cũ là tên gọi khác, đường dẫn / định danh / khuôn / API giữ nguyên --> là sổ cái và chỉ mục, không phải bản sao có thẩm quyền. |
| **Không phụ thuộc mô hình** | Silk là Markdown + frontmatter + phép chiếu Open Neuralese (bản nháp). Agent nào đọc được chuẩn đều dùng được; không hứa mọi mô hình cho cùng kết quả. |
| **Vòng của agent** | tìm → kiểm phạm vi → đọc đúng phiên bản → REUSE / EVOLVE / CREATE / NO-OP → kiểm chứng → ghi nhận, bằng công cụ đang có: Native Intake, Silk Completion Gate (mức nhắc), Failure Ledger, Evidence Ledger, Conformance, đồng ý chia sẻ. Bài học mới phát sinh **không** tự coi là đã duyệt. |
| **Thẩm quyền ở con người** | Kế thừa quyết định trong phạm vi đã được duyệt. Thiếu căn cứ, có mâu thuẫn, đổi chính sách hoặc có rủi ro nghiệp vụ thì đề xuất hoặc hỏi người có thẩm quyền. Silk không thay trách nhiệm của chuyên gia hay chủ doanh nghiệp. |
| **Ghép nhiều Silk** | Hướng dài hạn: AI kết hợp nhiều Silk cho một yêu cầu. Chưa tuyên bố làm được trọn vẹn khi chưa có bằng chứng end-to-end. |

Ai giữ gì: bizcity-platform giữ chuẩn và bộ kiểm; opensilk-growth giữ câu chữ; open-silk giữ runtime và framework; opensilk-benchmarks giữ bằng chứng. Không dựng hệ thống thứ hai.

## Bốn mặc định của OpenSilk <!-- [2026-12-14 06:05 PM Johnny Chu - Chu Hoàng Anh] MAT-12 -->

| Mặc định | Nghĩa |
|---|---|
| **Library First** | Không viết lại những gì đã có. |
| **Silk by Default** | Không để thất thoát tri thức mới. |
| **Evidence by Default** | Không tuyên bố đúng nếu chưa kiểm chứng. |
| **Zero Friction** | Không tạo thêm gánh nặng cho contributor. |

Khi hai điều kéo về hai phía thì **Zero Friction** quyết ai làm: việc thuộc về agent và công cụ, không đẩy sang contributor. **Evidence by Default** quyết được nói gì: thiếu bằng chứng thì ghi mức thấp, không bỏ qua.

## Ba tầng tài sản

| Tầng | Là gì | Agent làm gì |
|---|---|---|
| 1. Năng lực framework | UAR, UIF, người dùng, quyền, chứng từ, đồng bộ, Trust | dùng, không viết lại |
| 2. Thư viện kỹ thuật | hàm, lớp, SDK, mẫu | tra, import |
| 3. Silk Thread | tri thức nghiệp vụ hoàn chỉnh của một năng lực | tra theo ý định, kế thừa quy tắc, ngoại lệ, test |

## Nguyên tắc

1. **Dẫn, không chép.** Git là nguồn lịch sử.
2. **Bắt theo ngoại lệ.** Người dùng cứ vibe coding; agent tự giữ lại thứ đáng giữ. Không bắt ai viết thêm tài liệu, không đổ hội thoại.
3. **Trung thực trước đầy đủ.** Sợi chỉ có đặc tả vẫn có giá trị, miễn ghi đúng là chưa có mã.
4. **Riêng tư mặc định.** Chia sẻ phải có đồng ý; repo công khai không đồng nghĩa với đồng ý đưa vào thư viện chung.
5. **Dùng lại khi rẻ hơn, viết khi đơn giản hơn, luôn kiểm.** Tiền và tồn kho chỉ đi qua kernel có thẩm quyền.
6. **Đo rồi mới nói.** Công bố cả kết quả âm, kể cả khi Silk làm tốn hơn.
