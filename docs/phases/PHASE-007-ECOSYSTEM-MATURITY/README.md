# PHASE-007 — Độ trưởng thành hệ sinh thái: đo giá trị AI tạo ra và khép vòng học

<!-- [2026-12-12 03:48 PM Johnny Chu - Chu Hoàng Anh] MAT-00 — PHASE-007 mở theo đề xuất "Ecosystem Maturity & AI Impact Scoreboard v1.1" của chủ 2026-12-12 -->

> **Áp dụng cho:** bizcity-platform (đo, tổng hợp) · opensilk-benchmarks (thí nghiệm) · open-silk, open-ketoan (dùng thư viện, xử lý phát hiện) · tracking-open-library (hiển thị)
> **Trạng thái:** ◐ — MAT-01, MAT-07a xong; MAT-07b đang thử (chỉ nhắc). Q-MAT-1…6 chủ duyệt 2026-12-12 (§3). Cổng bắt buộc (MAT-07e) vẫn cần duyệt riêng sau đợt thử. <!-- [2026-12-12 04:46 PM Johnny Chu - Chu Hoàng Anh] MAT-07b — chủ duyệt Q-MAT-1…6, mở đợt thử -->
> **Nguồn yêu cầu:** `BIZCITY-ECOSYSTEM-MATURITY-AI-IMPACT-v1.1.md` (đề xuất của chủ, 2026-12-12; không chép vào repo). Chỗ khác với hiện trạng đã ghi ở [10-KIEM-KE](10-KIEM-KE-CHI-SO.md).

## 0. Một câu

**Hệ sinh thái trưởng thành khi người dùng làm xong việc nhanh hơn, rẻ hơn, ít phải can thiệp hơn mà vẫn đúng và an toàn, và mỗi lần dùng làm lần sau dễ hơn.** Số commit, số hàm, số test không phải thước đo.

Phase này không tạo sổ, chuẩn, registry, bộ kiểm hay điểm Trust mới. Nó nối các số đã có và chỉ bổ sung chỗ thật sự thiếu ([10 §1](10-KIEM-KE-CHI-SO.md)).

## 1. Việc theo gói

| Gói | Repo chủ trì | Việc | Cổng thoát | Trạng thái |
|---|---|---|---|---|
| MAT-01 | bizcity-platform | kiểm lại mốc đầu; nối chỉ số đề xuất vào danh mục 59 chỉ số; chỉ ra chỗ trùng, chỗ thiếu, chỗ lệch | mọi chỉ số có chỗ đo hoặc ghi thiếu; số kiểm lại được từ dữ liệu gốc | ✔ [10-KIEM-KE](10-KIEM-KE-CHI-SO.md) |
| MAT-02 | opensilk-benchmarks | chạy thử thí nghiệm Library Impact (LI-0…LI-2) | có lượt thật, gồm cả lượt hỏng | ◐ đợt 1 xong: 3 phiên, 0,59 USD, đều đạt 12 / 12 ([ORDER-1](https://github.com/hoanganh8389/opensilk-benchmarks/blob/main/experiments/ORDER-1.md)). **Không app nào dùng API của lõi** ⇒ bài này không đo được thư viện; chờ bài bản 2 <!-- [2026-12-12 05:43 PM Johnny Chu - Chu Hoàng Anh] MAT-02 — đợt 1 --> |
| MAT-03 | bizcity-platform · open-silk | khi nào dùng, khi nào không, ví dụ chạy được, vai; sửa câu tra trượt | độ phủ có mẫu số; bộ câu độc lập mới | ☐ nối với ASSET-2, META-2 ở [PHASE-005 · 34](../PHASE-005-LEAN-CODE/34-FUNCTION-LA-TAI-SAN.md) |
| MAT-04 | open-silk · các kit | đóng pilot Starter | theo [PHASE-006](../PHASE-006-BUSINESS-APP-STARTER/README.md) | ➡ làm ở PHASE-006 (BAS-05, BAS-06), không đếm lại ở đây |
| MAT-05 | bizcity-platform · tracking-open-library | nối CLL, Failure Ledger, bằng chứng, hoạt động thư viện thành phễu; cảnh báo số cũ | dựng lại tất định, không đếm hai lần | ☐ sau MAT-07b |
| MAT-06 | Open Workspace | thử với người không kỹ thuật (kế toán, bán hàng, kho, chủ shop) | có đồng ý tham gia, có đáp án nghiệp vụ | ☐ sau MAT-02 |
| MAT-07a | bizcity-platform | định nghĩa PR đủ điều kiện; đo 50 PR gần nhất của bốn repo | chạy lại ra cùng tệp; không lưu tên người | ✔ `tools/pr-cohort.mjs` (SC-MAT-0, SC-MAT-1); [mốc đầu](10-KIEM-KE-CHI-SO.md#3-mốc-đầu-tra-thư-viện-trước-khi-viết) |
| MAT-07b | bizcity-platform · open-ketoan | biên nhận tra cứu do máy sinh, chạy lại được; thử ở open-ketoan, chỉ nhắc, không chặn | có số: độ phủ, báo nhầm, thời gian mất thêm | ◐ đang thử từ `2026-12-12T09:46:42Z`: open-silk và open-ketoan, 30 PR đủ điều kiện đầu tiên ([§2](#2-đợt-thử-biên-nhận-mat-07b)) |
| MAT-07c | tracking-open-library | hiện phễu trên trang cộng đồng | dữ liệu đã ký; không đếm hai lần | ☐ sau khi MAT-07b có dữ liệu thật |
| MAT-07d | bizcity-platform · repo chủ | khép ít nhất một vòng: quan sát → sửa → phát hành → app khác dùng → kiểm lại | chuỗi liên kết đủ, không tính issue đóng suông | ☐ ứng viên: phát hiện 7 của pilot (open-silk #676), chờ bản phát hành |
| MAT-10 | open-agent (mới) · bizcity-platform · tracking-open-library | Open Agent Network: danh tính, biên nhận ký, chia sẻ repo, trang agent | [21 §6](21-KIEN-TRUC-OPEN-AGENT.md#6-nghiệm-thu) | ◐ Q-OA duyệt; công cụ công khai, bốn kit cài sẵn, đọc repo đồng ý xong; còn trang hiển thị và chạy thử <!-- [2026-12-12 06:29 PM Johnny Chu - Chu Hoàng Anh] MAT-10a — mở MAT-10 --> |
| MAT-07e | — | nâng cổng thành bắt buộc | chủ duyệt sau khi có số của MAT-07b | ☐ |

## 2. Đợt thử biên nhận (MAT-07b)

- **Phạm vi:** open-silk, open-ketoan; PR merge sau `2026-12-12T09:46:42Z`; dừng khi đủ 30 PR đủ điều kiện (gộp hai repo).
- **Chỉ nhắc, không chặn.** Trước khi mở PR: `node ../bizcity-platform/tools/pr-cohort.mjs branch --repo . --body <thân PR>`. Lệnh luôn thoát 0.
- **Đo:** `pr-cohort fetch --repo <repo> --since 2026-12-12T09:46:42Z`. Báo bốn số: độ phủ biên nhận, số lần nhắc nhầm (người duyệt ghi trong PR), thời gian mất thêm (người làm tự ghi), số `NOT_FOUND`.
- **Kết thúc:** trình chủ bốn số đó. Nhắc nhầm trên 5 % thì sửa luật chọn PR trước khi bàn tới cổng bắt buộc.

## 2b. Thứ tự làm

1. **MAT-07b:** thử biên nhận ở các PR của chủ trước, rồi mới tới người đóng góp. Mốc đầu cho thấy phần thiếu lớn nhất ở PR từ tài khoản chủ.
2. **MAT-02:** khi có khoá API. Chưa có lượt này thì **không có số nào** về token, tiền hay thời gian.
3. **MAT-07d**, rồi MAT-05, MAT-07c. Làm bảng hiển thị trước khi có dữ liệu chỉ cho ra ô trống.

## 3. Quyết định của chủ

| Mã | Câu | Kết quả |
|---|---|---|
| Q-MAT-1 | Sáu cấp trưởng thành: đặt mã gì? Bản đề xuất dùng L1–L6, trùng với bốn mức adoption L1–L4 (R-SB-8) | **Duyệt 2026-12-12:** **M1–M6**; báo riêng theo repo và bản, không cộng thành một điểm |
| Q-MAT-2 | Ngưỡng: bản đề xuất và danh mục 59 chỉ số khác nhau ([10 §2](10-KIEM-KE-CHI-SO.md)) | **Duyệt 2026-12-12:** giữ danh mục; ngưỡng của bản đề xuất chỉ dùng làm cổng lên cấp |
| Q-MAT-3 | Thử biên nhận ở open-ketoan và open-silk, chỉ nhắc trong 30 PR đủ điều kiện đầu tiên? | **Duyệt 2026-12-12:** thử; đo thêm thời gian mất và số lần nhắc nhầm |
| Q-MAT-4 | Luật "PR đủ điều kiện" ([10 §3](10-KIEM-KE-CHI-SO.md)): thêm tệp mã hoặc symbol xuất / action; sửa mã cũ để "chưa rõ" | **Duyệt 2026-12-12:** như đang đo; xem lại sau pilot |
| Q-MAT-5 | Thêm ba chỉ số thiếu vào danh mục: độ phủ tra cứu, độ phủ gắn PR / vai, số câu trượt được ghi lại | **Duyệt 2026-12-12:** thêm sau khi đợt thử có số, cùng một lần nâng `metric_schema_version` |
| Q-MAT-6 | Thí nghiệm: bản đề xuất muốn 3 cấu hình × 5 bài; thiết kế LI hiện có là 3 nhóm × 5 lượt trên một bài | **Duyệt 2026-12-12:** chạy thiết kế hiện có trước (đo được nhiễu giữa các lượt), rồi mới mở sang 5 bài |

### 3a. Open Agent Network: chủ duyệt 2026-12-12 <!-- [2026-12-12 06:29 PM Johnny Chu - Chu Hoàng Anh] MAT-10a — Q-OA-1…6 -->

| Mã | Câu | Kết quả |
|---|---|---|
| Q-OA-1 | Cho ghi công agent trong biên nhận và trang thư viện, **vẫn cấm** ở commit, PR, ghi chú phát hành ([ADR-0005](../../adr/ADR-0005-danh-tinh-va-ghi-cong-agent.md))? | **Duyệt 2026-12-12:** đồng ý |
| Q-OA-2 | Mở công khai repo `open-agent`? Hiện riêng tư | **Duyệt 2026-12-12:** đã mở: [open-agent](https://github.com/hoanganh8389/open-agent) |
| Q-OA-3 | Repo của người ngoài vào thư viện khi có tệp đồng ý, hiện nhãn "cộng đồng, chưa kiểm"? | **Duyệt 2026-12-12:** đồng ý; chữ của họ không vào góc nhìn agent |
| Q-OA-4 | Đưa cầu nối vào bốn kit và `templates/tarball-app` làm mặc định? | **Duyệt 2026-12-12:** đồng ý; chỉ là công cụ lúc phát triển, không bao giờ chặn |
| Q-OA-5 | Danh tiếng: hiện số đếm trước, mô phỏng điểm sau, giữ `bol_rank@1`? | **Duyệt 2026-12-12:** đồng ý |
| Q-OA-6 | Người đóng góp từ ngoài nhận agent ở đâu? | **Duyệt 2026-12-12:** tệp cùng khuôn trong repo hồ sơ của họ (`<tên>/<tên>`) |

**Bản đồ tài liệu chủ yêu cầu:** kiến trúc, an toàn, lộ trình, nghiệm thu: [21](21-KIEN-TRUC-OPEN-AGENT.md) · danh tính, khởi tạo, biên nhận, nghe hoạt động, chia sẻ repo, luật agent: [22](22-HOP-DONG-OPEN-AGENT.md) · danh tiếng, thước đo: [23](23-DANH-TIENG-VA-THUOC-DO.md) · ma trận tích hợp: [20](20-KIEM-KE-OPEN-AGENT.md).

### 3b. Sáu cấp (Q-MAT-1)

Cấp là điều kiện tích luỹ, xét riêng từng repo và từng bản. Thiếu bằng chứng thì ghi "đang xét", không ghi cấp.

| Cấp | Nghĩa | Cổng lên cấp (ngưỡng của bản đề xuất, Q-MAT-2) |
|---|---|---|
| M1 | chạy đúng | dựng, migrate, nghiệm thu nghiệp vụ có đáp án; ca lỗi được thử |
| M2 | dùng lại lõi | có CAPABILITY-MAP, ghim bản, không chép lõi, nâng cấp được |
| M3 | tìm ra được | Hit@5 ≥ 90 %, Hit@1 ≥ 75 % trên bộ câu độc lập; ≥ 90 % năng lực trọng yếu có "khi nào dùng" |
| M4 | có bằng chứng | 100 % cổng trọng yếu bắt buộc đạt, đúng SHA và bản |
| M5 | tự tốt lên | ≥ 80 % phát hiện đủ điều kiện được khép vòng trong hạn; có app khác dùng lại |
| M6 | người dùng tự làm được việc | ≥ 80 % việc được chấp nhận, giảm ≥ 30 % thời gian trung vị so với đối chứng |

Hiện chưa repo nào được xét cấp. Với open-silk beta.21: M3 chưa đạt (Hit@5 75 %, Hit@1 50 %), M4 chưa đạt (5 / 12 cổng).

### 3c. Đợt 1 của MAT-02 dạy gì <!-- [2026-12-12 05:43 PM Johnny Chu - Chu Hoàng Anh] MAT-02 — đợt 1 -->

- Bài điều chuyển hàng bỏ qua đăng nhập, quyền, duyệt và kế toán, tức là bỏ đúng phần lõi lo. Phần còn lại agent tự viết khoảng 200 dòng trong một đến hai phút.
- Vì vậy chênh lệch token giữa ba nhóm **không có ý nghĩa**, và **không chạy nốt 12 phiên** trên bài này.
- Bài đo được phải **không thể đạt nếu thiếu thứ lõi cung cấp**: đăng nhập và vai, tách đơn vị, duyệt trước khi xuất, nhật ký, nâng cấp khi đã có dữ liệu. Mọi nhóm làm cùng một bài, cùng phép nghiệm thu.
- Đây cũng là giới hạn thật của lời chào "bắt đầu với 90 %": app nhỏ, một đơn vị, không quyền thì dùng lõi chưa chắc lợi hơn viết mới.

## 4. Ràng buộc

- Số chưa đo ghi `UNKNOWN` kèm lý do. Không suy ra tiết kiệm từ số import hay số lần tra.
- Thiếu biên nhận **không** có nghĩa là người làm không tra. Không xếp hạng, không phạt cá nhân từ số này; tệp đo không lưu tên.
- Biên nhận chỉ chứng minh câu tra đó ra kết quả đó trên bản đó. Nó không chứng minh đã tra *trước* khi viết, cũng không chứng minh hàm chạy đúng.
- Câu tra nêu ý định, không chứa dữ liệu khách. Công cụ từ chối câu có email hoặc dãy số dài.
- Không đổi canon, thước đo Trust, nhóm A–E của SilkBench hay cổng đang chạy.

## 5. Nhật ký

- 2026-12-12 03:48 PM — Mở phase; MAT-01, MAT-07a xong; công cụ của MAT-07b xong. Còn sáu câu chờ chủ.
- 2026-12-12 04:46 PM — Chủ duyệt Q-MAT-1…6. Mở đợt thử biên nhận ở open-silk và open-ketoan. MAT-02 **chưa chạy**: vẫn cần khoá API (Q-LCL-28).
- 2026-12-12 06:29 PM — Chủ giao Open Agent Network (đề xuất v1.6), dặn chưa vội chạy benchmark. Kiểm kê, kiến trúc, hợp đồng, ADR-0005 (đề xuất) và công cụ `open-agent` 0.1.0 xong. Sáu câu Q-OA chờ chủ.
- 2026-12-12 06:39 PM — Chủ duyệt Q-OA-1…6 ("đồng ý theo đề xuất"). `open-agent` công khai; bốn kit cài sẵn cầu nối (agent #20, accounting #21, crm #20, erp #21); `community-repos` chạy thật: 14 repo có chủ đề `opensilk` ngoài danh sách, 0 repo có tệp đồng ý ⇒ 0 repo được liệt kê.
- 2026-12-12 06:50 PM — Chủ đồng ý liệt kê bốn kit và `opensilk-pilot`: năm repo có tệp đồng ý trên nhánh chính, `library/_community/repos.json` có năm dòng đầu tiên.
- 2026-12-12 10:05 PM — Chủ cho agent tự claim, tự mở và gộp PR. Năm repo đã nhận khoá; chín biên nhận đầu tiên, cả chín khớp nội dung; `library/_community/receipts.json` vào thư viện.
- 2026-12-13 01:27 AM — Đợt thử biên nhận đủ số: [kết quả](11-KET-QUA-DOT-THU-BIEN-NHAN.md): 0 / 5 PR đủ điều kiện có biên nhận chạy lại được. Chưa đề xuất bắt buộc.
