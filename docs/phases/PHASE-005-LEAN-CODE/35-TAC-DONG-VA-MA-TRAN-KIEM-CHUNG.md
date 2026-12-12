# PHASE-005 · 35 — LCL-ASSET: tác động đo được và ma trận kiểm chứng năng lực

<!-- [2026-12-12 02:23 PM Johnny Chu - Chu Hoàng Anh] LCL-ASSET — theo yêu cầu "Public Impact & Capability Verification" của chủ 2026-12-12: nối vào LCL-ASSET, Adoption Scoreboard, Verification Run, SilkBench -->

> **Trạng thái:** lát dữ liệu đã chạy với lượt kiểm thật trên open-silk `0.8.0-beta.21`. Bảng yêu cầu, trang `/open-library/impact/` và việc tách ba chiều tin cậy đã được chủ duyệt 2026-12-12; chỉ còn lượt thử LI chờ chủ (§7). <!-- [2026-12-12 02:37 PM Johnny Chu - Chu Hoàng Anh] LCL-ASSET — chủ duyệt Q-LCL-24, Q-LCL-26, Q-LCL-27; Q-LCL-28 vẫn chờ -->
> **Đây là một lát của LCL-ASSET** ([34](34-FUNCTION-LA-TAI-SAN.md), phần dữ liệu của ASSET-5). Không có phase, sổ bằng chứng, engine đo, registry hay dịch vụ mới.

## 1. Câu hỏi phải trả lời

Thư viện chỉ có giá trị khi nó làm việc tốt hơn, và điều đó phải đo được. Có năm câu:

1. Có nhanh hơn không?
2. Có tốn ít token và tiền hơn không?
3. Có bớt viết lại mã và bớt nợ không?
4. Có giữ được bảo mật và dữ liệu liên tục không?
5. Nghiệp vụ có đúng không?

Hiện **chưa câu nào có số so với đối chứng**. Câu 4 và 5 mới có bằng chứng kiểm thử cho từng tuyên bố, ở một bản.

## 2. Nối vào cái đã có

| Cần | Dùng lại |
|---|---|
| Bản ghi một lượt chạy | [`bizcity_verification_run@1`](../../standard/BIZCITY-VERIFICATION-RUN-v1.md), ghi bằng `tools/ghi-bang-chung.mjs` của repo chủ |
| Chỉ số, mục tiêu, trạng thái | 59 chỉ số và luật R-SB-1…8 của [ADOPTION-SCOREBOARD](../../standard/BIZCITY-ADOPTION-SCOREBOARD-v1.md) |
| Công bố | `library/manifest.json` đã ký ⇒ plugin tracking-open-library |
| Đo đối chứng | SilkBench (opensilk-benchmarks), nhóm A–E giữ nguyên |

Bốn lớp tri thức (danh mục hàm, mô tả, cách dùng, bằng chứng) là bốn góc nhìn trên dữ liệu đó, không phải bốn kho.

## 3. Tệp

| Tệp | Ai viết | Nội dung |
|---|---|---|
| `library/_impact/profiles.json` | người, qua PR | **yêu cầu**: sáu năng lực × sáu chiều, các tuyên bố, test chứng minh từng tuyên bố |
| `library/_impact/evidence/<repo>/<bản>.json` | `library-impact import` | lượt kiểm nhập từ sổ của repo chủ, chỉ thêm |
| `library/_impact/<repo>/<bản>.json` | `library-impact build` | **thực tế**: trạng thái từng tuyên bố, từng ô, từng cổng, kèm `run_id` |
| `library/_impact/kpi-map.json` | người, qua PR | KPI ⇒ chỉ số trong danh mục, hoặc ghi rõ danh mục chưa có |
| `library/_impact/summary.json`, `IMPACT.md` | `library-impact build` | bảng tổng hợp cho plugin và cho người đọc |

Hai bảng yêu cầu và thực tế luôn tách nhau. Đánh dấu "bắt buộc" không bao giờ trông như "đã đạt".

## 4. Luật

| Mã | Luật |
|---|---|
| R-LIM-1 | Mỗi tuyên bố hoặc trỏ test, hoặc nêu khoảng trống (`no_test`, `no_imported_run`, `no_benchmark_run`). Ô không áp dụng hoặc có điều kiện phải có lý do. |
| R-LIM-2 | Lượt chỉ được nhập khi hợp lệ theo chuẩn, đo **đúng commit của bản phát hành**, và báo cáo khớp `sha256` đã ghi. |
| R-LIM-3 | Cây mã không sạch, lượt quá giờ hoặc dở dang: giữ trong lịch sử, không dùng làm bằng chứng. |
| R-LIM-4 | `PASS` khi mọi test của tuyên bố đạt. Ca bỏ qua là `BLOCKED`. Ca không chạy là `UNKNOWN`. Lượt sau hỏng thắng lượt trước đạt. |
| R-LIM-5 | Bằng chứng của bản cũ chỉ thành `STALE` ở bản mới, không thành `PASS`. |
| R-LIM-6 | Cổng trọng yếu đóng cho tới khi ô đó `PASS`. Không gộp điểm: ô đạt không bù ô thiếu. |
| R-LIM-7 | Chưa đo thì `UNKNOWN` kèm lý do, không ghi 0. Tỷ lệ luôn có tử số, mẫu số. |
| R-LIM-8 | `PASS` chỉ nói về tuyên bố đứng cạnh nó, ở bản đó. Không phải chứng nhận cho cả hệ thống. |
| R-LIM-9 | Thư viện không được mang tên trùng đường dẫn của trang: `impact`, `capability`, `intent`, `industry`, `repos`, `agents`, hoặc một mã ngôn ngữ (`en`, `vi`, `pt-br`…). Kiểm ở SC-LIM-1. <!-- [2026-12-12 06:50 PM Johnny Chu - Chu Hoàng Anh] MAT-10e — thêm repos, agents --> |

Ô bị `FAIL` ở chiều bảo mật chỉ hiện tuyên bố và mã lý do. Chi tiết khai thác đi đường báo lỗi bảo mật, không lên `library/`.

```bash
node tools/library-impact.mjs import --run <thư mục lượt> --repo open-silk --release <bản> --write
node tools/library-impact.mjs build --write
node tools/library-impact.mjs check          # SC-LIM-1, SC-LIM-2 (npm test); --self-test: SC-LIM-0 (26 vector, 9 đột biến)
```

## 5. Số đo đầu tiên (open-silk 0.8.0-beta.21)

- Lượt `20261212T071553626Z-6454fc94fe26cacb`: 121 / 121 ca đạt, PostgreSQL thật, cây mã sạch, commit `5c086dc9`.
- Tuyên bố bắt buộc có bằng chứng: **47 / 55**. Cổng trọng yếu đạt: **5 / 12**.
- Bốn cổng kế toán đóng vì nhân kế toán nằm ở open-ketoan, chưa có lượt nào được nhập. Ba cổng còn lại thiếu một tuyên bố mỗi cổng: đối soát trọn chuỗi chứng từ, tồn kho đối chiếu độc lập, quyền đọc tệp sao lưu.
- Bảng đầy đủ: [`library/_impact/IMPACT.md`](../../../library/_impact/IMPACT.md).

Hai việc lộ ra khi đo:

1. **Tìm kiếm kém đi khi thư viện lớn lên.** Bộ 40 câu đang ghim beta.18 (608 tài sản): Hit@5 92,5 %. Chạy thử trên beta.21 (3.486 tài sản): Hit@5 **87,5 %**, Hit@1 67,5 %, dưới ngưỡng 90 %. Kết quả khớp mờ chen lên trước. Bảng để `STALE`; việc sửa là xếp hạng tra cứu, không phải hạ ngưỡng hay sửa câu hỏi.
   **Đã sửa 2026-12-12 (`bol_search@2`)** <!-- [2026-12-12 02:54 PM Johnny Chu - Chu Hoàng Anh] LCL-ASSET — xếp hạng tra cứu ở 3.486 tài sản -->: chữ phải khớp từ đầu từ ("han" không còn khớp "c*han*ge"), và kết quả khớp nhiều vế hơn đứng trước. Đo trên beta.21:

   | Bộ câu | n | Hit@1 trước ⇒ sau | Hit@5 trước ⇒ sau | MRR trước ⇒ sau |
   |---|---|---|---|---|
   | Bộ cũ (dùng để chỉnh) | 40 | 67,5 % ⇒ 67,5 % | 87,5 % ⇒ 90 % | 0,780 ⇒ 0,781 |
   | Bộ mới, độc lập | 24 | 37,5 % ⇒ 50 % | 70,8 % ⇒ **75 %** | 0,530 ⇒ 0,624 |

   Bộ mới viết trước khi so các cách, cho ba gói mà bộ cũ chưa có. Con số gần thực tế hơn là 75 %, không phải 90 %. Đã thử bốn cách (giữ nguyên; chỉ khớp đầu từ; thêm "nhiều vế trước"; nhân điểm với số vế): hai cách cuối ngang nhau, chọn cách dễ giải thích hơn. Chênh lệch trên bộ cũ chỉ là một câu.
2. **Chạy test ở open-silk làm bẩn cây mã** vì ba tệp `data/nhat-ky/…` bị commit nhầm. Lượt đầu (`…771b2f738cac122a`, 120 / 121) vì thế không dùng được. Sửa ở open-silk.

## 6. Đo từng lớp tri thức: LI-0 … LI-5

Thiết kế nằm ở opensilk-benchmarks (`experiments/library-impact.json`, METHODOLOGY › Library Impact). Đây là một chiều thêm trên nhóm B, không đổi nhóm nào.

| Nhóm | Agent nhận thêm | Chạy được chưa |
|---|---|---|
| LI-0 | không gì, chỉ lõi và mã nguồn | được |
| LI-1 | danh sách hàm, chữ ký | được |
| LI-2 | mô tả, vai, lớp | được |
| LI-3 | khi nào dùng, khi nào không | **chưa**: thư viện chưa có nội dung này (ASSET-2) |
| LI-4 | ví dụ chạy được | **chưa**: như trên |
| LI-5 | điều gì đã chứng minh, điều gì chưa | **chưa**: cần LI-3, LI-4 trước |

Công cụ từ chối chạy một nhóm rỗng, vì kết quả sẽ bị đọc nhầm thành "tri thức này vô ích". Chưa có lượt nào.

## 7. Quyết định của chủ

| Mã | Câu | Kết quả |
|---|---|---|
| Q-LCL-24 | Mức tin cậy T0–T4: giữ một thang, hay tách ba chiều (cách dùng, kiểm chứng, mức được dùng)? | **Chốt 2026-12-12: tách ba chiều.** Được dùng nhiều không có nghĩa là đúng. Định nghĩa: [34 §3](34-FUNCTION-LA-TAI-SAN.md) |
| Q-LCL-26 | Duyệt bảng yêu cầu sáu năng lực × sáu chiều và các cổng trọng yếu trong `profiles.json` | **Chốt 2026-12-12: duyệt như đang có.** Đổi bảng hoặc cổng về sau phải hỏi lại chủ |
| Q-LCL-27 | Trang công khai ở `/open-library/impact/`? | **Chốt 2026-12-12: đồng ý.** `impact` là từ cấm đặt tên thư viện (R-LIM-9) |
| Q-LCL-28 | Chạy thử LI-0, LI-1, LI-2 trên bài B05, mỗi nhóm 5 lượt (15 phiên, mỗi phiên tối đa 90 phút)? | **còn chờ**: cần khoá API của chủ, container dùng một lần và lệnh "chạy" |

## 8. Việc kế tiếp

| Việc | Repo | Chờ |
|---|---|---|
| Trang impact và tab Verification trên trang tài sản | tracking-open-library | — |
| Nhập lượt kiểm của nhân kế toán (năm chiều đang trống) | open-ketoan | bản thư viện công khai của open-ketoan |
| Tra cứu: sáu câu còn trượt ở bộ độc lập (đồng nghĩa, mô tả tiếng Anh) | bizcity-platform, open-silk | META-2 |
| Test cho năm khoảng trống `no_test` | open-silk | — |
| Trích "khi nào dùng" và ví dụ (ASSET-2) | bizcity-platform, open-silk | chốt khuôn ADR-0003 |
