# 30 · MAT-11 — Silk Thread: kiểm kê, khoảng trống, lộ trình, nghiệm thu

<!-- [2026-12-13 04:58 PM Johnny Chu - Chu Hoàng Anh] MAT-11 — kế hoạch Silk Thread theo đề bài của chủ 2026-12-13. -->

> **Chuẩn:** [`bizcity_silk_thread@1`](../../standard/BIZCITY-SILK-THREAD-v1.md) (nháp) · **Canon:** [SILK-THREAD](../../canon/SILK-THREAD-CANON.md) (đề xuất)
> **Trạng thái:** ◐ — kiểm kê, chuẩn nháp, bộ kiểm, mười sợi nháp. Chưa đưa vào khuôn init, chưa vào Open Library.

## 1. Kiểm kê và khoảng trống (2026-12-13, đọc `origin/main`)

| Cần | Đã có | Thiếu thật | Nguy cơ trùng |
|---|---|---|---|
| Đặc tả, quy tắc, nghiệm thu | khuôn Starter, `khung@1`, phiếu nghiệm thu | — | Silk chép lại quy tắc |
| Dùng lõi theo năng lực | `CAPABILITY-MAP.md`, `capability-check` | không nối tới quy tắc nghiệp vụ, test, lịch sử | **cao nhất** |
| Học năng lực xuyên repo | `capability_learning@1`, adoption | không có nội dung nghiệp vụ | dùng chung khoá, không lập sổ mới |
| Bằng chứng, lỗi | Evidence Ledger, Failure Ledger | — | — |
| Ghi công, đồng ý | Open Agent biên nhận, `open-agent.json` | đồng ý cho tri thức nghiệp vụ | lập trường quyền chia sẻ riêng |
| Tra cứu | thư viện symbol ký số, `library-agent` | tra theo **ý định nghiệp vụ** của một app | index thứ hai cho symbol |
| Truy vết yêu cầu | `excel_traceability@1`, traceability của screenshot-to-anything | chỉ trong một lần sinh app | định mã yêu cầu mới |
| Một tệp nối mọi thứ theo năng lực | **không có** | **đúng chỗ Silk lấp** | — |

Kết luận: chỉ thêm **một loại tệp, một bộ kiểm, một index sinh máy**. Không repo, runtime, database, ledger hay registry mới.

## 2. Trách nhiệm từng repo

| Repo | Vai với Silk | Việc | Khi nào |
|---|---|---|---|
| bizcity-platform | chủ chuẩn | canon, chuẩn, bộ kiểm, khuôn | đợt này |
| open-ketoan | pilot | `docs/silk/` mười sợi nháp; chủ nghiệp vụ duyệt | đợt này (nháp) |
| opensilk-*-kit, opensilk-skills | Native Silk | luật trong `opensilk-init`, chép khuôn, ghim bản platform | sau Q-SILK-2 |
| clone-everything | nguồn `BR-n` / `AT-n` | build sinh sợi từ BusinessSpec | sau Golden Case 2 |
| open-silk | tầng 1, 2 | không đổi lõi; khuôn `templates/item-business-app` thêm một dòng tra Silk | sau Q-SILK-2 |
| open-kiot, open-cake | người dùng lại | Golden Case 3 | sau Golden Case 2 |
| open-agent | ghi công, đồng ý | tệp đồng ý cho `sharing: library` | sau Q-SILK-3 |
| tracking-open-library | hiển thị | trang sợi đã công bố | sau Silk Index |
| opensilk-benchmarks | bằng chứng | nhánh đo Silk (§6) | khi chủ ra lệnh chạy |
| opensilk-growth, agentless-skill | phân phối, định tuyến | không đổi trước khi có số | — |

## 3. Lộ trình và checklist

| Mã | Việc | Nghiệm thu | Trạng thái |
|---|---|---|---|
| MAT-11a | kiểm kê, khoảng trống | bảng §1 | ✔ |
| MAT-11b | canon + chuẩn nháp + khuôn | `standard-check` đạt | ✔ |
| MAT-11c | `tools/silk.mjs` | `--self-test` 15 ca, trong `npm test` | ✔ |
| MAT-11d | Golden Case 1: mười sợi ở open-ketoan | `silk check` 0 phát hiện; trạng thái không vượt bằng chứng | ◐ nháp; chủ chọn KHO04, KHO01, định danh mặt hàng để duyệt, chưa ai duyệt |
| MAT-11e | chủ duyệt Q-SILK-1…5 | câu trả lời ghi ở §5 | ◐ 4/5 đã quyết; Q-SILK-3 quyết một phần (8 sợi open-ketoan), repo ngoài: có cơ chế tự khai, chưa repo nào khai |
| MAT-11f | Native Silk vào khuôn init | repo mới có luật, khuôn, lệnh tra; không thêm bước cho người dùng | ✔ (mục 6e) |
| MAT-11g | Golden Case 2: repo mới, một nghiệp vụ thật qua nhiều prompt | §4 | ◐ đã có bài 9 phiên, chủ đã duyệt đáp án (opensilk-benchmarks `experiments/golden-case-2/`); chưa chạy |
| MAT-11h | Golden Case 3: A tạo → B dùng và sửa → C dùng bản sửa | §4 | ☐ sau 11g |
| MAT-11i | Silk Index trong Open Library | chỉ sợi có đồng ý, qua bộ lọc nội dung | ✔ 8 sợi open-ketoan trong `library/_silk/`, hiện trên bizcity.vn từ 14/12/2026 ([31](31-Q-SILK-3-OPEN-LIBRARY.md)) |
| MAT-11j | đo bốn nhóm | §6 | ☐ **nợ**: chủ hoãn ngân sách đo (13/12/2026) |
| MAT-16a | Silk Ledger Index: index đủ sáu quan hệ + chiều ngược; chống trùng ý định (SILK-12, lệnh `dupes`); quản trị quan hệ (SILK-13) <!-- [2026-12-15 09:35 PM Johnny Chu - Chu Hoàng Anh] MAT-16 SL --> | `silk --self-test` 156 ca (SL-1…9, SL-C1…C3); 7/7 đột biến bị bắt; 11 sợi open-ketoan 0 phát hiện | ☑ platform #255; `docs/silk/index.json` của open-ketoan sinh lại ở open-ketoan #1872 |
| MAT-16b | Silk Composition: phép chiếu tự nạp bất biến từ sợi được `requires` / `extends` / `composed_of` <!-- [2026-12-15 09:46 PM Johnny Chu - Chu Hoàng Anh] MAT-16b SC --> | `silk --self-test` 164 ca (SC-1…6, SC-P1…P2); 7/8 đột biến bị bắt, 1 tương đương (thẻ-only không mang essence nên không có gì để lộ); sợi thật `inventory.stock-transfer` nạp 3 bất biến của `catalog.item-identity` | ☑ mã #256; `_neuralese-open-ketoan.json` sinh lại: 3 sợi mang bất biến kế thừa (`catalog.combo-identity`, `inventory.short-receipt-return`, `inventory.stock-transfer`) |
| MAT-16c | Silk Continuity: cập nhật sợi FEFO, giá bán, thêm sợi chính sách mua hàng theo nghiệp vụ đã lên `main` của open-ketoan | `silk check` 12 tệp 0 phát hiện; `stale` OK cho ba sợi; pre-push open-ketoan ĐẠT <!-- [2026-12-15 09:55 PM Johnny Chu - Chu Hoàng Anh] MAT-16c --> | ☑ open-ketoan #1872: `inventory.fefo-picking` 0.3.0 (bán bỏ lô quá hạn, NT-BH-125), `pricing.fixed-selling-price` 0.2.0 (chốt NT-DM-025/027, `spec: decided`), sợi mới `purchasing.purchase-policy` 0.1.0 (`sharing: repo`, chưa có đồng ý công bố nên không lên thư viện). Còn: `inventory.fifo-picking` STALE vì cùng thay đổi `lot.service.ts` |
| MAT-16d | Semantic Reconciliation: `silk reconcile` đối chiếu từng quy tắc của sợi STALE với vùng định nghĩa ký hiệu được dẫn; ghim lại sợi không bị chạm <!-- [2026-12-15 11:04 PM Johnny Chu - Chu Hoàng Anh] MAT-16d --> | `silk --self-test` 175 ca (RC-1…11), 6/6 đột biến bị bắt; chạy thật trên open-ketoan `b68e8fe61`: 9 sợi STALE ⇒ 5 REPIN, 4 REVIEW với đúng quy tắc bị chạm (posting R01, item-identity R04, fifo-picking R01–R04, stock-transfer R04) | ☑ open-ketoan #1874 (5e95e71ef): 5 sợi ghim lại, 4 sợi đọc lại và sửa; 12/12 FRESH, check 0 lỗi |
| MAT-16e | Cross-repo Composition: nạp bất biến từ sợi `owner/repo:id` của repo khác, cùng luật đồng ý nội dung <!-- [2026-12-15 11:20 PM Johnny Chu - Chu Hoàng Anh] MAT-16e --> | `silk --self-test` 181 ca (SC-7…9, SC-P3…5), 6/6 đột biến bị bắt; `silk project|publish --with owner/repo=<thư mục>` | ☑ công cụ; sợi thật đầu tiên: open-kiot #46 `retail.line-money` extends `hoanganh8389/open-ketoan:sales.pos-line-money` (open-ketoan #1897). Thử cục bộ với đồng ý tạm (không đẩy): nạp đủ 4 bất biến của open-ketoan, 0 cảnh báo. Hiện cả hai sợi `sharing: repo` nên `--with` báo thiếu, đúng luật — vào thư viện khi chủ ghi đồng ý. Sợi ghi hai mâu thuẫn thật: hoàn từng phần (làm tròn riêng từng lần vs luỹ kế) và chưa thuế (chia số chưa / đã làm tròn) <!-- [2026-12-16 09:29 AM Johnny Chu - Chu Hoàng Anh] MAT-16e --> **LIVE (2026-12-16 11:18 AM):** chủ đồng ý công bố (open-ketoan #1899, open-kiot #47), thư viện thế hệ 38 (#266), chủ `wp tol sync`. Đo bằng curl: thế hệ 38 VERIFIED; `agent/silks/hoanganh8389/open-kiot/retail.line-money?level=essence&format=md` 200 mang đủ 4 bất biến `open-ketoan:sales.pos-line-money R01…R04`; sợi open-ketoan 200; `llms.txt` có open-kiot. <!-- [2026-12-16 11:18 AM Johnny Chu - Chu Hoàng Anh] MAT-16e --> |

## 4. Tiêu chí nghiệm thu ba Golden Case

1. **Retrospective:** ≥ 10 sợi; 100 % quy tắc có nguồn; `silk check` đạt; sợi chỉ-đặc-tả ghi `spec-only`; một người nghiệp vụ đọc ≥ 3 sợi và ghi lỗi tìm được.
2. **Native:** ≥ 5 prompt trong đó ≥ 2 lần người dùng sửa nghiệp vụ; sợi phản ánh cả hai lần sửa; người dùng không làm thao tác nào cho Silk; ghi thời gian và token agent dành cho Silk.
3. **Compounding:** ba repo; B và C tra ra sợi bằng `find`; B có cải tiến được A chấp nhận qua PR; ghi công đúng người; có run_id test ở B và C; ghi cả chi phí tra và tích hợp.

## 5. Quyết định của chủ

| Mã | Câu | Kết quả |
|---|---|---|
| Q-SILK-1 | tên | giữ "Silk Thread"; định danh là **Silk ID** (2026-12-13) |
| Q-SILK-2 | INIT / AGENTS chung | đồng ý; Native mặc định, mức nhắc (2026-12-13) |
| Q-SILK-3 | ai đồng ý công bố vào Open Library | **quyết một phần** (14/12/2026): 8 sợi open-ketoan được công bố cả nội dung (open-ketoan #1672). Sợi của repo ngoài: đã có cơ chế repo tự khai `share.silk` (cổng D, chưa repo nào khai); bảy điểm ở [31] §2 chưa được duyệt từng điểm. Phân tích ở [31](31-Q-SILK-3-OPEN-LIBRARY.md) <!-- [2026-12-14 05:15 PM Johnny Chu - Chu Hoàng Anh] POS-013 --> |
| Q-SILK-4 | khuôn `skeleton` | không thêm ô; đặt tên dấu quốc tế (2026-12-13) |
| Q-SILK-5 | mở rộng chuẩn trong MAT-11 | đồng ý (2026-12-13) |

Đã cho (chủ, 2026-12-13): hướng Less Rediscovery; Native Silk mặc định cho repo nghiệp vụ; khối README; theo dõi theo ngày; tự merge từng lát của MAT-11. **Chưa cho:** công bố tri thức vào Open Library, sửa sổ kế toán, chi tiền chạy API, phát hành, cổng chặn.

## 6. Đo (thiết kế, chưa chạy)

| Nhóm của đề bài | Ứng với SilkBench |
|---|---|
| A — từ đầu | A `baseline` |
| B — lõi | B `opensilk-core` |
| C — lõi + thư viện | LI-1 / LI-2 (hiện ngoài báo cáo nhóm) |
| D — lõi + thư viện + Silk | **chưa có**: thêm nhánh vào `tools/run.mjs`, `report.mjs`, `results/schema.json` |

Ký tự A–D của đề bài **không** trùng A–E của SilkBench; không đổi nhóm đang có. Đo: token, thời gian, chi phí tra / tạo / sửa sợi / tích hợp, số lần giải thích lại, số lần sửa AI, tỉ lệ qua acceptance, hồi quy. Cùng model, công cụ, đề, nghiệm thu; ≥ 5 lượt đạt mỗi nhánh mới nói về giảm.

Bài đo phải **thật sự cần tri thức nghiệp vụ** (vd điều chuyển có duyệt, shop nhận duyệt, thiếu hàng trả lại, giới hạn xem tồn). Bài MAT-02 đợt 1 cho thấy bài quá nhỏ không đo được gì.

## 6b. Khác gì một bản tóm tắt bàn giao <!-- [2026-12-13 06:38 PM Johnny Chu - Chu Hoàng Anh] MAT-11 -->

Tóm tắt bàn giao (nhóm SC-1) rẻ hơn và phải là đối chứng. Silk chỉ đáng giữ nếu hơn ở bốn chỗ **máy kiểm được**: quy tắc có nguồn ghim commit; báo nguồn đã đổi (`stale`, `impact`); trạng thái không tự nâng; ID ổn định qua phiên và repo. Chưa có số nào chứng minh bốn chỗ đó tiết kiệm; nếu SC-3 không hơn SC-1 thì thu nhỏ Silk. Chưa khảo cứu tài liệu ngoài, nên không dẫn nghiên cứu nào.

## 6c. Chỉ số KR (đề xuất, chưa vào danh mục)

Thêm vào danh mục chỉ số phải nâng `metric_schema_version` cùng đợt Q-MAT-5 đang chờ, nên chưa thêm. Mọi số hiện là `UNKNOWN`.

| KR | Đo | Ghi chú |
|---|---|---|
| KR01 giảm token tìm lại · KR02 thời gian tới đúng ngữ cảnh · KR03 token vào | SC-0…SC-3 | cần lượt có trả phí |
| KR04 số lần phải giải thích lại · KR08 tỉ lệ bắt đúng quyết định | kịch bản ≥ 6 phiên | đáp án ghi trước |
| KR05 bất biến trọng yếu còn nguyên | oracle độc lập | rào chắn, yêu cầu 100 % trong bài thử |
| KR06 chi phí ròng mỗi thay đổi được nhận · KR07 chi phí giữ sợi | mọi lượt, kể cả hỏng | North Star cùng thời gian tới kết quả tin được |

## 6d. Lát và nghiệm thu LR <!-- [2026-12-13 06:38 PM Johnny Chu - Chu Hoàng Anh] MAT-11 -->

| Lát | Nội dung | LR | Trạng thái |
|---|---|---|---|
| P0 | kiểm kê, quyết định | — | ✔ |
| P1 | chuẩn 0.2.0, bộ kiểm, nạp dần, impact | LR-03, 04, 06, 07, 11, 17 | ◐ có ca tự kiểm; LR-05 chờ người nghiệp vụ |
| P2 | Native trong khối chung, starter, kit; retrofit open-ketoan | LR-01, 02, 12 | ◐ LR-01 đạt (dự án trống, chạy `starter` hai lần: lần 2 ghi 0 tệp); LR-02 chưa chạy; LR-12 còn chờ người nghiệp vụ duyệt ≥ 3 sợi |
| P3 | khối README, delta ngày | LR-08, 09 | ◐ LR-10 đạt: hai repo cùng Silk ID thì thư viện trả cả hai, khoá `owner/repo:id`, bỏ sợi của repo mình vẫn giữ của repo kia (ca tự kiểm LR-10; trang và REST theo `/silks/<owner>/<repo>/<id>`) <!-- [2026-12-16 12:00 PM Johnny Chu - Chu Hoàng Anh] MAT-14 --> |
| P4 | Golden Case 2, 3 | LR-13, 14 | ☐ cần người duyệt và người dùng |
| P5 | đo SL / SC | LR-15, 16, 18 | ☐ cần ngân sách, gold facts và oracle; mới có thiết kế nháp `experiments/less-rediscovery.json` (chưa khoá, 0 lượt) |
| P6 | bảng điểm, mở rộng có kiểm soát | LR-18 | ☐ giữ mức nhắc tới khi có số |

## 6e. Đã lên `main` (13/12/2026) <!-- [2026-12-13 07:51 PM Johnny Chu - Chu Hoàng Anh] MAT-11 -->

Bằng chứng chạy cục bộ (`LOCAL_ONLY`: CI GitHub không khởi động được vì tài khoản bị khoá thanh toán). Chưa phát hành bản nào; chưa đo ai thật sự dùng.

| Repo | PR | Có gì |
|---|---|---|
| bizcity-platform | #187, #188 | chuẩn 0.2.0, `silk.mjs`, khối chung, starter |
| open-ketoan | #1611, #1628 | 10 sợi retrospective (0 kiểm chứng bằng run_id, 0 nghiệm thu) |
| open-cake · open-kiot · opensilk-pilot | #38 · #26 · #10 | `docs/silk` rỗng, khối README; số nghiệp vụ `UNKNOWN` |
| open-silk | #693 | chỉ đồng bộ khối chung |
| opensilk-{agent,accounting,crm,erp}-kit · opensilk-skills | #28, #29, #28, #29 · #19 | starter có Silk; đọc cả dấu cũ |
| opensilk-benchmarks | #27 | thiết kế SL/SC, chưa chạy |

Mốc nền delta ngày của open-ketoan: 10 sợi retrospective, `new_native` 0, `reused` `UNKNOWN`.

## 6f. Nợ đo <!-- [2026-12-13 08:00 PM Johnny Chu - Chu Hoàng Anh] MAT-11 -->

Chủ quyết 13/12/2026: ngân sách đo **ghi nợ**, chưa chạy. Cho tới khi có lượt đo, mọi số KR là `UNKNOWN` và Silk giữ mức nhắc.

Còn thiếu trước lượt đầu: kiểm hộp đen cho luật mới của S1, S4, S6; bộ chạy nối nhiều phiên; lệnh chi của chủ.

## 6g. Đợt công bố đầu vào Open Library <!-- [2026-12-13 09:58 PM Johnny Chu - Chu Hoàng Anh] MAT-11 -->

Chủ quyết 13/12/2026: **công bố sợi**, đợt đầu là sợi có ghi công contributor hiện tại của open-ketoan.

Tám sợi: `accounting.debt-reconciliation`, `accounting.posting-traceability`, `catalog.item-identity`, `inventory.fefo-picking`, `inventory.fifo-picking`, `inventory.short-receipt-return`, `inventory.stock-transfer`, `inventory.transfer-request`.

Điều kiện trước khi một sợi lên:

1. Người được ghi công đã được báo và có thể rút tên.
2. Sợi có `sharing: library` và `consent_ref` trỏ tới tệp đồng ý (SILK-2).
3. Bước công bố và bộ lọc nội dung đã có mã (MAT-11i, **chưa có**).

Công bố không nâng trạng thái: sợi chưa duyệt vẫn hiện là chưa duyệt. Đồng ý thay cho nghiệp vụ của một doanh nghiệp khác (Q-SILK-3 ở repo ngoài) **chưa quyết**.

<!-- [2026-12-13 10:06 PM Johnny Chu - Chu Hoàng Anh] MAT-11i -->
**Đã đưa lên (13/12/2026):** chủ xác nhận contributor đã đồng ý (ghi ở open-ketoan `docs/silk/CONSENT.md`, PR #1653); `silk.mjs publish` ghi `library/_silk/open-ketoan.json` (8 sợi, chỉ thẻ và link ghim commit), manifest thế hệ 24 đã ký. Trang web Open Library **chưa đọc** tệp này.

<!-- [2026-12-14 12:49 AM Johnny Chu - Chu Hoàng Anh] Q-SILK-3 -->
**14/12/2026:** phạm vi đồng ý của 8 sợi này mở từ thẻ sang nội dung (open-ketoan #1672); index phát thêm `content`, manifest thế hệ 25. Trang hiển thị: [31](31-Q-SILK-3-OPEN-LIBRARY.md).

## 6h. Mốc KPI Native Silk <!-- [2026-12-13 10:13 PM Johnny Chu - Chu Hoàng Anh] MAT-11 -->

Mục tiêu (chủ, 13/12/2026): contributor làm việc bình thường thì tri thức tự sinh ra; chủ dự án không phải tự đi bóc tách. Đo bằng `silk.mjs kpi … --since 2026-12-13T21:00:00+07:00`.

| Chỉ số | Mốc 13/12/2026 |
|---|---|
| Sợi retrospective | 10 |
| Sợi native | 0 |
| Người tạo sợi qua agent | chưa ghi nhận |
| Sợi trong Open Library | 8 |
| Được repo khác tái sử dụng | `UNKNOWN` |
| Được nghiệm thu | 0 |
| Merge đụng vùng có sợi / có sửa sợi | 0 / 0 |

Chưa có bằng chứng agent của contributor tự làm theo luật. Bằng chứng đầu tiên là PR nghiệp vụ thật có dòng `Silk:`.

## 7. Nhật ký

- 2026-12-13 04:58 PM — Mở MAT-11: kiểm kê, canon đề xuất, chuẩn nháp, bộ kiểm, khuôn.
- 2026-12-13 06:38 PM — Chủ đồng ý Less Rediscovery; chuẩn 0.2.0, dấu `bizcity:skeleton@1`, Native Silk, khối README, delta ngày.
- 2026-12-13 07:51 PM — Rollout: init ba repo nghiệp vụ, kit và skill, đăng ký thiết kế đo (mục 6e).
- 2026-12-13 08:00 PM — Chủ đồng ý làm Golden Case 2 và hoãn ngân sách đo (mục 6f).
- 2026-12-13 08:30 PM — Chủ duyệt đáp án Golden Case 2 (`gold.json`), trước mọi lượt chạy.
- 2026-12-13 09:58 PM — Chủ chọn công bố sợi, contributor hiện tại đi trước (mục 6g). Chưa sợi nào được công bố.
- 2026-12-13 10:06 PM — Công bố đợt đầu: 8 sợi open-ketoan vào `library/_silk/`.
- 2026-12-13 10:13 PM — Native Silk: luật dặn công cụ, cùng PR, ghi công; thêm lệnh `kpi`; ghi mốc (mục 6h).
