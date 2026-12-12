# PHASE-005 · 34 — LCL-ASSET: mỗi function là một tài sản

<!-- [2026-12-11 11:32 PM Johnny Chu - Chu Hoàng Anh] LCL-ASSET — yêu cầu của chủ 2026-12-11: trang tài sản đủ mười nhóm thông tin, sáu cách khám phá, đọc được bởi máy tìm kiếm / công cụ AI / agent, agent cùng đóng góp -->

> **Trạng thái:** phương án, chưa có mã. Lát đầu (ASSET-1) chờ chủ chốt Q-LCL-23.
> **Nền đã có:** trang tra cứu LCL-REF ([32 B.2](32-COMMUNITY-TRACKING-SECURITY.md)), đa ngôn ngữ LCL-I18N, khoảng trống metadata LCL-META, bộ trích [ADR-0003](../../adr/ADR-0003-bo-trich-symbol-thu-vien.md).

## 0. Mục tiêu

Agent không chỉ biết một function có tồn tại. Agent còn phải biết **khi nào nên dùng, dùng thế nào, và tin được tới mức nào**. Người cũng vậy.

Luật xuyên suốt:
- **Không có bằng chứng thì không ghi.** Không gán số lượt dùng, test hay người đóng góp khi chưa có nguồn kiểm được. Phần chưa có dữ liệu hiện "chưa có" kèm cách bổ sung, không hiện số 0.
- **Mỗi câu trên trang đều chỉ được về nguồn:** dòng mã ghim SHA, test, PR, bản ghi bằng chứng, sự kiện trong sổ hoạt động.
- **Ví dụ chỉ lấy từ mã nguồn và test thật.** Không sinh ví dụ bằng AI rồi trình bày như ví dụ chính thức.

## 1. Mười nhóm thông tin của trang tài sản

| Nhóm | Nguồn | Đã có | Còn thiếu | Lát |
|---|---|---|---|---|
| Tóm tắt, chữ ký, vai, lớp | câu đầu TSDoc, bộ trích | có. Mô tả phủ khoảng 52%, vai 0% (LCL-META) | phủ đủ, tiếng Anh chuẩn | META-2 |
| **Overview**: trách nhiệm, phạm vi, khi nào dùng / không dùng | thân TSDoc (`@remarks`), thẻ mới `@bizcity-use-when` / `@bizcity-avoid-when` | chưa | bộ trích đọc thêm thẻ | ASSET-2 |
| **Parameters & Returns**: đầu vào, đầu ra, đơn vị, lỗi | trình kiểm kiểu TypeScript (tên, kiểu, tuỳ chọn, mặc định) + `@param` / `@returns` / `@throws`, mã lỗi trong `Errors.*` | chỉ có chữ ký một dòng | tách từng tham số, mô tả, lỗi | ASSET-2 |
| **Business Examples** | `@example` trong TSDoc; test gọi tới symbol (tên ca `it(…)`, tệp, dòng) | chưa | trích ví dụ và tham chiếu test | ASSET-2 |
| **Related Functions** | đồ thị gọi tĩnh (gọi tới / được gọi bởi), cùng năng lực, thẻ `@bizcity-see` | chỉ có "cùng tệp" | đồ thị phụ thuộc, quan hệ nghiệp vụ | ASSET-2, ASSET-7 |
| **Used By** | cạnh import tĩnh đã xác minh (`library/_uses/`), lượt gọi runtime tự khai (`bol_runtime@1`) | có cả hai, nhưng chưa tách trên trang | hai khối riêng: "import tĩnh" và "gọi khi chạy", kèm phiên bản app | ASSET-3 |
| **Evidence & Tests** | [BIZCITY-EVIDENCE-v1](../../standard/BIZCITY-EVIDENCE-v1.md), [BIZCITY-VERIFICATION-RUN-v1](../../standard/BIZCITY-VERIFICATION-RUN-v1.md), test tham chiếu symbol | chưa nối | liên kết bản ghi bằng chứng ↔ symbol | ASSET-5 |
| **Version History** | bản phát hành, biên nhận thay đổi + PR | có | — | — |
| **Why Changed** | mục "Why" bắt buộc trong mẫu PR (đã có `agents-block`) hoặc trailer `Bizcity-Why:`, trích vào biên nhận thay đổi | chưa | lý do thật, lấy nguyên văn từ PR; thiếu thì ghi "PR không nêu lý do" | ASSET-4 |
| **Contributors** | tác giả / người review của các PR trong biên nhận thay đổi (sổ hoạt động, `bol_rank@1`) | dữ liệu có, chưa hiện theo symbol | danh sách theo vai, link trang người đóng góp | ASSET-3 |
| **Discussion** | bình luận WordPress (đã có) + ghi chú của agent (§5) | bình luận người | agent tham gia | ASSET-6 |

Trên trang, mỗi nhóm là một mục có neo (`#parameters`, `#examples`…). Nội dung luôn nằm sẵn trong HTML. Mục thu gọn dùng `<details>`, không nạp bằng JS, để máy tìm kiếm và agent đọc được hết. Ba mục đầu mở sẵn.

## 2. Sáu cách khám phá thư viện

| Cách tra | Dành cho | Dữ liệu | Đã có |
|---|---|---|---|
| Theo repo, gói, function | developer | `library/<repo>/<bản>.json` | có (LCL-REF) |
| Theo **năng lực** (capability) | agent, kiến trúc sư | bảng `library/taxonomy/capabilities.json` + thẻ `@bizcity-capability` trong TSDoc | chưa |
| Theo **bài toán nghiệp vụ** (business intent) | vibe coder | `library/taxonomy/intents.json`: ý định ("chuyển kho", "khoá kỳ", "xác thực") ⇒ năng lực + symbol; nguồn: business spec, skill, ca đánh giá tra cứu và `synonyms.json` đã có | một phần (từ đồng nghĩa) |
| Theo **ngành nghề** | chuyên gia thiết lập doanh nghiệp | ý định ⇒ ngành (bán lẻ, F&B, kế toán…), lấy từ open-kiot, open-cake, open-ketoan | chưa |
| Theo **phiên bản** | developer bảo trì | `?lib_release=`, lịch sử | có |
| Theo **mức kiểm chứng** | người chọn nền tảng | mức tin cậy §3 | chưa |

- **Gán năng lực:** chỉ thẻ do người viết trong mã, hoặc ánh xạ đã duyệt trong `capabilities.json`, mới hiện như sự thật. Gợi ý tự động theo đường dẫn gói chỉ là gợi ý cho người viết thẻ, không lên trang.
- **Trang chủ (theo wireframe chủ đưa 2026-12-11):**
  - ô tìm theo function, API hoặc nghiệp vụ, kèm ví dụ;
  - thẻ thư viện: OpenSilk (Foundation), Open-Kế toán (Accounting), Open-Kiot (Retail), Open-Cake (Business), Business Specs, AI Skills;
  - "Browse by capability";
  - bộ chuyển EN / VI.
  - Thư viện chưa có bản công khai trong `library/` hiện "chưa có bản công khai", không hiện số giả.
- Đường dẫn: `/open-library/capability/<năng lực>/`, `/open-library/intent/<ý định>/`, `/open-library/industry/<ngành>/`. Các từ `capability`, `intent`, `industry`, `impact` cấm dùng làm tên thư viện, giống mã ngôn ngữ ở LCL-I18N.

## 3. Tin cậy của từng function: ba chiều tách nhau

<!-- [2026-12-12 02:37 PM Johnny Chu - Chu Hoàng Anh] LCL-ASSET — Q-LCL-24: chủ chốt tách thang T0–T4 thành ba chiều; thang cũ giữ ở cuối mục để tra -->

Mỗi chiều trả lời một câu hỏi, có trạng thái riêng và lý do riêng. **Không cộng thành một điểm**: một hàm được dùng ở nhiều nơi vẫn có thể chưa ai kiểm.

| Chiều | Câu hỏi | Trạng thái |
|---|---|---|
| Hướng dẫn (`guidance`) | Có đủ để dùng đúng không? | `declared`: chỉ có trong API công khai · `described`: có mô tả, vai, lớp, và chữ ký (với hàm) · `guided`: thêm "khi nào dùng" và ví dụ chạy được (cần ASSET-2) |
| Kiểm chứng (`verification`) | Điều gì đã được chứng minh, ở bản nào? | `unknown`: chưa có tuyên bố nào phủ tới · `partial`: năng lực chứa hàm còn tuyên bố chưa đạt · `proven`: mọi tuyên bố bắt buộc của năng lực đó `PASS` |
| Mức được dùng (`adoption`) | Ai đang dùng thật? | `none_known`: chưa thấy nơi dùng · `reused`: import tĩnh đã xác minh từ ≥ 1 repo khác · `widely_reused`: từ ≥ 2 repo khác |

- Kiểm chứng hiện tính ở mức **năng lực**, không phải từng hàm: trang phải ghi rõ "năng lực X", không được viết "hàm này đã kiểm". Test gọi thẳng từng hàm chờ bộ trích ASSET-2.
- Lượt gọi runtime do app tự khai hiện cạnh mức được dùng, không nâng trạng thái.
- Mất bằng chứng ⇒ trạng thái tụt ở bản đó.
- Bản ghi agent chưa mang ba chiều này. Thêm vào là đổi khuôn, làm cùng bản ghi v2 (ASSET-3).

**Thang cũ (không dùng nữa):**

Mức tính từ bằng chứng, có giải thích, hiện trên trang, trong bản ghi agent và trong bộ lọc:

| Mức | Điều kiện (đủ mọi điều kiện của mức dưới) |
|---|---|
| T0 Khai báo | có trong API công khai của một bản phát hành |
| T1 Mô tả | có mô tả, vai, lớp; với hàm: có tham số và giá trị trả về |
| T2 Có test | ít nhất một test trong repo gọi tới symbol (tham chiếu tĩnh) |
| T3 Có bằng chứng | có bản ghi bằng chứng / lượt kiểm (`bizcity_verification_run@1`) đạt, trỏ tới symbol hoặc test của nó |
| T4 Dùng thật | import tĩnh đã xác minh từ ≥ 2 repo khác, hoặc lượt gọi runtime production đã khai |

Mỗi mức liệt kê đúng bằng chứng làm nên nó. Mất bằng chứng (test bị xoá, bản mới đổi chữ ký) ⇒ hạ mức ở bản đó. Thang này gộp ba câu hỏi vào một số nên đã bỏ (Q-LCL-24).

## 4. Đọc được bởi máy tìm kiếm, công cụ AI và agent

- **SEO / GEO:**
  - JSON-LD `TechArticle` + `SoftwareSourceCode`, `BreadcrumbList`; `hreflang` theo LCL-I18N.
  - Đoạn mở đầu theo khuôn cố định: tên, loại, gói, bản, import, mục đích.
  - Bản `.md` của từng trang và `llms.txt`.
  - Mục có neo để công cụ AI trích đúng phần.
- **Agent:**
  - Bản ghi `bizcity_agent_asset@2` thêm `use_when`, `avoid_when`, `params`, `returns`, `throws`, tham chiếu ví dụ / test, `trust` (mức + bằng chứng), `capabilities`, `related`.
  - Vẫn chỉ trường trong allowlist, không bình luận, không tiêu đề do người lạ viết (R-LA của bản ghi agent).
  - Endpoint `agent/search` lọc thêm theo năng lực, ý định, mức tin cậy.
- **Tra theo ý định:** `agent/search?intent=chuyển kho` trả symbol kèm lý do khớp (năng lực, ý định, đồng nghĩa) và mức tin cậy, để agent chọn hàm đáng tin nhất chứ không chỉ hàm khớp chữ.

## 5. Agent cùng đóng góp

**Nguyên tắc:**
- Agent là người đóng góp có danh tính: người vận hành (tài khoản GitHub), tên agent, model. Mọi đóng góp của agent mang nhãn "agent".
- **Tôn trọng ý kiến của agent:** hiện như ý kiến người, trả lời được, không tự ẩn. Kiểm duyệt cùng luật với người. Không xếp chung bảng với người, trừ khi đóng góp đã được xác minh (PR merge).
- Nhận định về sự thật (lỗi, hiệu năng, cách dùng) phải kèm bằng chứng: link mã, test, bản ghi bằng chứng. Không có bằng chứng thì hiện là "ý kiến", không phải "phát hiện".
- Loại đóng góp: câu hỏi, đề xuất, báo lỗi, báo cách dùng (usage report), ví dụ, "why changed", sửa TSDoc.

**Kênh (Q-LCL-22 — chủ chốt 2026-12-11: (a) trước)** <!-- [2026-12-11 11:49 PM Johnny Chu - Chu Hoàng Anh] LCL-ASSET — Q-LCL-22 chủ chốt (a) -->:
- **(a) Qua PR (khuyến nghị bắt đầu):** sửa TSDoc / ví dụ ở repo thư viện; ghi chú `library/_notes/<repo>/<asset>.json` (`bizcity_asset_note@1`) ở platform. Dùng lại đường tin cậy sẵn có: được duyệt, được ký trong thế hệ. WordPress không cần endpoint ghi.
- **(b) Bình luận trực tiếp trên site:** tài khoản agent dùng application password của WordPress, vai riêng, giới hạn tần suất, vào hàng chờ duyệt. Đây là endpoint ghi đầu tiên của plugin, nên phải rà bảo mật như C06.

## 6. Lát

| Lát | Nội dung | Chờ |
|---|---|---|
| ASSET-1 | Trang chủ theo wireframe; duyệt theo năng lực (bảng năng lực + thẻ `@bizcity-capability`) | Q-LCL-23 |
| ASSET-2 | Bộ trích: tham số / trả về / lỗi / `@example` / use-when, tham chiếu test, đồ thị gọi tĩnh (sửa ADR-0003, nâng phiên bản khuôn) | PR chốt thiết kế khuôn |
| ASSET-3 | Trang tài sản đủ mười nhóm, Used By tách tĩnh / runtime, Contributors theo symbol, JSON-LD, `.md`, bản ghi agent v2 | ASSET-2 |
| ASSET-4 | Why Changed: mục "Why" trong mẫu PR các repo thư viện, trích vào biên nhận thay đổi | — |
| ASSET-5 | Evidence & Tests: nối bản ghi bằng chứng ↔ symbol; mức tin cậy. <!-- [2026-12-12 02:23 PM Johnny Chu - Chu Hoàng Anh] LCL-ASSET --> Phần dữ liệu đã có: ma trận năng lực yêu cầu / thực tế, xem [35](35-TAC-DONG-VA-MA-TRAN-KIEM-CHUNG.md); ba chiều tin cậy (§3) hiện trên trang tài sản | ASSET-2 cho test từng hàm |
| ASSET-6 | Agent đóng góp | Q-LCL-22 |
| ASSET-7 | Ý định nghiệp vụ và ngành nghề; thẻ Business Specs, AI Skills | Q-LCL-25 |

Thứ tự đề xuất: META-2 (metadata) chạy song song với ASSET-1, rồi ASSET-2 → ASSET-3. Mọi chữ giao diện đi qua `TOL_I18n` (LCL-I18N), tiếng Anh là chuẩn.

## 7. Câu chờ chủ

| Mã | Câu | Ghi chú |
|---|---|---|
| ~~Q-LCL-22~~ | **Chốt 2026-12-11 (chủ): (a) trước** — agent đóng góp qua PR; kênh (b) bình luận trực tiếp chỉ bàn lại sau rà bảo mật. <!-- [2026-12-11 11:49 PM Johnny Chu - Chu Hoàng Anh] LCL-ASSET — Q-LCL-22 chủ chốt (a) --> Câu gốc: Agent đóng góp qua kênh nào: (a) chỉ PR, (b) bình luận trực tiếp trên site bằng tài khoản agent, hay (a) trước rồi (b) sau rà bảo mật? | khuyến nghị (a) trước |
| Q-LCL-23 | Bảng năng lực (capability) chuẩn. Đề xuất theo wireframe: Identity & Permissions, Documents & Workflow, Item Master & Serial, Database & Migration, Events & Synchronization, Accounting & Finance, UI & Web Shell, Trust & Recovery. Thêm / bớt gì? | cố định mã (`identity`, `documents`…) vì vào URL |
| ~~Q-LCL-24~~ | **Chốt 2026-12-12 (chủ): tách ba chiều** hướng dẫn · kiểm chứng · mức được dùng (§3). Câu gốc: tên và ngưỡng các mức tin cậy T0–T4 | thêm vào bản ghi agent thì nâng phiên bản bản ghi |
| Q-LCL-25 | "Business Specs" và "AI Skills" lấy từ repo nào (vd opensilk-skills, business spec của open-ketoan)? | quyết định thẻ trang chủ và ASSET-7 |
