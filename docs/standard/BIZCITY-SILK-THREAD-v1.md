# `bizcity_silk_thread@1` — Silk Thread: một ý định nghiệp vụ, một sợi liên kết

<!-- [2026-12-13 04:56 PM Johnny Chu - Chu Hoàng Anh] MAT-11 — chuẩn nháp Silk Thread theo đề bài của chủ 2026-12-13 ("One Business Intent. One Silk Thread."). -->

> **Phiên bản:** 0.2.0-draft · 2026-12-13 · **Trạng thái:** **Nháp** — Q-SILK-1, 2, 4, 5 chủ đã quyết 2026-12-13; Q-SILK-3 còn mở (§10). Native ở mức nhắc, không chặn repo nào. <!-- [2026-12-13 06:38 PM Johnny Chu - Chu Hoàng Anh] MAT-11 -->
> **Đứng dưới:** [Silk Thread Canon](../canon/SILK-THREAD-CANON.md) · [APP-SKELETON](BIZCITY-APP-SKELETON-v1.md) §2b (một nguồn cho mỗi ô) · [CAPABILITY-LEARNING](BIZCITY-CAPABILITY-LEARNING-v1.md).
> **Kiểm:** `node tools/silk.mjs check --repo <repo>` · tự kiểm `node tools/silk.mjs --self-test`.
> **Không nhầm với:** Silk Protocol ([NC-009](../research/NC-009-SILK-PROTOCOL.md), giao thức giữa các nút) và "sợi chỉ" định danh xuyên app của thương hiệu Open Silk. Silk Thread ở đây là **tệp tri thức của một năng lực nghiệp vụ**.

## 0. Một câu

**Một tệp Markdown cho một năng lực nghiệp vụ, chỉ dẫn tới nơi tri thức đang nằm (đặc tả, quy tắc, mã, test, bằng chứng, nghiệm thu), để người và agent đi sau không phải đọc lại cả repo.**

Nói theo định vị: Silk là **kinh nghiệm thực tế chuyển giao được** (nghiệp vụ hoặc kỹ thuật), không phụ thuộc mô hình AI. Luật của ý này (hai loại, nguồn có thẩm quyền, thẩm quyền ở con người) ở [Silk Thread Canon](../canon/SILK-THREAD-CANON.md) mục "Silk là kinh nghiệm thực tế chuyển giao được". <!-- [2026-12-19 05:58 PM Johnny Chu - Chu Hoàng Anh] EXP — chủ chốt 2026-12-19: Silk là kinh nghiệm thực tế chuyển giao được (lớp kinh nghiệm); không thêm loại Silk, schema, index, engine hay runtime -->

## 1. Ranh giới: Silk không thay thứ gì

| Đã có | Silk làm gì |
|---|---|
| BUSINESS-SPEC, `00-CANON.md`, phiếu nghiệm thu, ADR | dẫn tới; không chép nội dung |
| `CAPABILITY-MAP.md` (mỗi năng lực một dòng REUSE / ADAPT / A / B / C) | dòng có thể trỏ tới tệp Silk; Silk không lặp quyết định dùng lõi |
| Capability Learning (`capability_key`, ca, adoption) | Silk **dùng chung khoá** `id` = `capability_key`; chuyện tái sử dụng giữa repo ghi ở sổ đó |
| Evidence Ledger (`run_id`), Failure Ledger (`L-…`) | chỉ dẫn mã |
| Open Agent biên nhận, `.bizcity/open-agent.json` | ghi công agent và đồng ý chia sẻ lấy từ đó |
| Open BA (tên cũ Open Library; symbol) <!-- [2026-12-22 01:45 PM Johnny Chu - Chu Hoàng Anh] OPEN-BA — chủ 2026-12-22: Open Library đổi tên hiển thị thành Open BA (Open Business Analysis), repo hoanganh8389/open-ba; tên cũ là tên gọi khác, đường dẫn / định danh / khuôn / API giữ nguyên --> | Technical Index vẫn là thư viện; Silk Index là lớp nghiệp vụ (§7) |
| `clone_everything_spec@2`, `excel_traceability@1` | giữ nguyên mã `BR-n` / `AT-n` của chúng khi dẫn |

Silk **không** phải runtime, database, ledger, registry, điểm Trust, hay bản sao tài liệu.

### 1b. Failure Ledger là bộ nhớ kinh nghiệm của One Silk <!-- [2026-12-20 09:55 PM Johnny Chu - Chu Hoàng Anh] PHASE-003 FL-SILK — chủ chốt 2026-12-20 -->

Chủ dự án chốt 2026-12-20: Failure Ledger là bộ nhớ kinh nghiệm trọng yếu của One Silk, **đo tăng trưởng hằng ngày cùng với Business Silk và Trust Silk**. Nó **không** phải loại Silk thứ ba: bài học giữ định danh riêng ở sổ lỗi, không tự sinh sợi.

- Nhiều lỗi có thể củng cố một sợi; một lỗi có thể liên quan nhiều sợi và nhiều repo. Không sợi nào bắt buộc phải có lỗi lịch sử; không ngoại lệ nghiệp vụ nào tự thành bài học.
- Liên kết viết **một lần** ở sợi, mục `Lỗi đã biết`, mỗi dòng một bài học: `- open-silk:L-215 · R01 · áp dụng` (mã trần = sổ của repo chứa sợi). Trust Silk sinh từ catalog không sửa tay: liên kết của nó đi qua `property_refs`.
- Chiều ngược tính ra khi đọc: `node tools/silk.mjs failures <repo:L-nn> --repo <dir> [--with owner/repo=<dir>]`. Không đổi frontmatter, index hay sổ lỗi.
- Trước khi lập kế hoạch: `find` và `dupes` cho sợi, `kiem-loi-da-gap --tra` cho bài học. Tra, lập chỉ mục, chép hay thêm liên kết chỉ là **khám phá**; truyền thừa chỉ tính khi repo nhận tự chạy ca liên quan và có bằng chứng.
- Tăng trưởng: open-silk `node tools/kiem-loi-da-gap.mjs --tang-truong`. Bằng chứng xử lý giao dịch và biên nhận chạy test là hai loại riêng; không đưa bill, khách, nhân sự, sao kê vào sổ hay sợi.

### 1c. Các đoạn của vòng học (LL1–LL7) <!-- [2026-12-24 08:49 PM Johnny Chu - Chu Hoàng Anh] EXP-LOOP FL-07 — chủ duyệt Q-LL-1…4 -->

Một bài học trong Failure Ledger đi qua bảy đoạn, cộng dồn (hụt đoạn dưới thì không có đoạn trên), tính ra từ nguồn sẵn có, không khai. Bảng nào báo "vòng học" phải nói rõ đếm tới đoạn nào; "vòng khép kín" không dùng làm nhãn khi không kèm đoạn.

| Đoạn | Điều kiện | Nguồn |
|---|---|---|
| LL1 Recorded | bài học có trong sổ, nguyên nhân khác `unknown` | sổ lỗi |
| LL2 Guarded | đã sửa, có test nêu ở Cách phòng, tính chất có mã | sổ lỗi, `stability-properties.json` |
| LL3 Proven | đối chứng đỏ/xanh còn hiệu lực (`controlProof: red-green`) | `fl-doi-chung.json` |
| LL4 Verified | biên nhận chạy PASS ở commit đo, test không đổi sau lượt (`learningState: verified`) | sổ bằng chứng, `trust-evidence.json` |
| LL5 Published | Silk nối hai chiều, sợi qua M1, có trong chỉ mục Open BA | §1b, §7d, Open BA |
| LL6 Reused | việc sau tra Silk trước commit mã, REUSE / EVOLVE, có lượt test PASS | cổng M4 (§7d) |
| LL7 Adaptive | chạy lại sau ≥ 3 ngày vẫn PASS, có vòng NO-OP, không tái phát | cổng M5 (§7d) |

M1–M5 gắn với một Silk, LL gắn với một bài học; hai thang dùng chung bằng chứng, không quy đổi số. Bản ghi tính ra `learning_loop@1` (chỉ con trỏ, không chép dữ liệu) và bộ ghép `silk.mjs loop`: [PHASE-003 · 60-HOP-DONG-VONG-HOC](../phases/PHASE-003-FAILURE-LEDGER/60-HOP-DONG-VONG-HOC.md) · lệnh `node tools/silk.mjs loop [<repo:L-nn>] --repo <open-silk> [--with owner/repo=<dir>]… [--open-ba <dir>] [--json]`. Tái dùng chỉ tính bằng biên nhận intake; tái phát trước mắt chỉ đếm bài học "mở lại" trong sổ.

## 2. Tệp và vị trí

`docs/silk/<id>.silk.md`, `id` dạng `nhóm.tên` (vd `inventory.transfer-request`). Index sinh máy: `docs/silk/index.json` (không sửa tay). Khuôn: [`templates/silk-thread/TEMPLATE.silk.md`](../../templates/silk-thread/TEMPLATE.silk.md).

**Silk ID** = `id` = `capability_key` của Capability Learning. Trong repo dùng `id`; xuyên repo viết `owner/repo:id` kèm `version` và commit ghim. Silk ID không phải `item_id`, `doc_ref` hay Silk Protocol. ID giữ nguyên khi đổi mã nguồn hay tên hiển thị; đổi nghĩa thì sợi mới `supersedes` sợi cũ, không tái dùng ID đã bỏ. Biến thể ở repo khác ghi `derived_from`, không ghi đè sợi gốc.

## 3. Frontmatter (máy đọc)

Bắt buộc: `silk` (`bizcity_silk_thread@1`), `id`, `title`, `intent` (một câu), `version` (semver của sợi), `language`, `repo`, `commit` (40 hex: mọi tham chiếu tính theo commit này), `updated`, và sáu trạng thái:

| Trường | Giá trị | Ghi chú |
|---|---|---|
| `origin` | `retrospective` · `native` | trích từ quá khứ hay tích luỹ từ đầu |
| `spec` | `proposed` · `decided` · `mixed` | chốt nghiệp vụ |
| `implementation` | `spec-only` · `partial` · `implemented` | có mã hay chưa |
| `verification` | `none` · `reported` · `run` | `reported` = tài liệu nói đã chạy; `run` cần `runs: [run_id]` |
| `acceptance` | `not-recorded` · `pending` · `mixed` · `accepted` | `accepted` cần `acceptance_ref: [phiếu]` |
| `sharing` | `repo` · `library` | `repo` = công khai đúng bằng repo chứa nó; `library` cần `consent_ref` |

Tuỳ chọn: `keywords`, `requires`, `extends`, `related`, `supersedes`, `derived_from`, `composed_of` (id trong cùng repo, hoặc `repo:id`). <!-- [2026-12-15 09:35 PM Johnny Chu - Chu Hoàng Anh] MAT-16 SL --> Khai **một chiều** ở sợi phụ thuộc; index tự tính chiều ngược (`inbound`: `required_by`, `extended_by`, `related_by`, `superseded_by`, `derived_by`, `composed_into`). Quan hệ có hướng (`requires`, `extends`, `composed_of`, `derived_from`) không được tạo vòng. Trước khi tạo sợi mới: `node tools/silk.mjs dupes "<ý định>" --repo <repo>` (thoát 3 nếu đã có sợi gần ý định đó). <!-- [2026-12-15 09:46 PM Johnny Chu - Chu Hoàng Anh] MAT-16b SC --> **Ghép bất biến (Silk Composition):** phép chiếu (`silk project`, Open Library) tự nạp mọi quy tắc loại `invariant` của sợi được `requires` / `extends` / `composed_of`, bắc cầu tối đa 3 tầng, không lặp khi có vòng; chúng nằm ở mục "Bất biến kế thừa" cuối essence và trong `constraints.invariants` dạng `<sợi>#R01`. Không chép sang tệp sợi (một nguồn sự thật). Ở Open Library chỉ nạp từ sợi đã chia sẻ nội dung; sợi không nạp được ghi vào `constraints.warnings`.

### 3b. Hồ sơ sợi: Business Silk và Trust Silk (One Silk Rule, nháp chờ chủ duyệt) <!-- [2026-12-16 10:56 PM Johnny Chu - Chu Hoàng Anh] ONE-SILK lát A -->

Một họ Silk, một định nghĩa, một bộ công cụ (`check`, `index`, `find`, `dupes`, `show`, `project`, `stale`, `reconcile`, `publish`). Chỉ khác hồ sơ nội dung và oracle kiểm chứng.

| Trường | Giá trị | Luật |
|---|---|---|
| `kind` | `business` (mặc định khi vắng) · `trust` | Sợi cũ không có trường này giữ nguyên nghĩa; index chỉ ghi `kind` khi khác `business` nên index cũ không đổi |
| `property_refs` | danh sách mã thuộc tính `XX-00` | bắt buộc khi `kind: trust`, cấm khi `business`. Nội dung có thẩm quyền của bất biến, phạm vi, oracle, revision nằm ở catalog thuộc tính của repo (vd `docs/trust/stability-properties.json`); tệp sợi trust chỉ dẫn chiếu hoặc là bản SINH từ catalog, không sửa tay |

Với Trust Silk: `id` là mã Silk (vd `trust.idempotency`), **không** phải `capability_key` (Capability Learning chỉ áp cho Business Silk); mã thuộc tính cũ (`TS-03`) giữ nguyên trong `property_refs`. Sửa kỹ thuật thuần vẫn đi Failure Ledger, không ép mọi PR tạo sợi. `acceptance` / `verification` vẫn theo §3: không suy M3 từ `acceptance: accepted`, không ghi `verification: run` khi chỉ có bằng chứng cục bộ chưa công khai. Kiểm: SILK-14.

**Tương thích** và **tái sử dụng giữa repo** không khai tay: tính từ phiên bản ghim, `stale` (§6) và sổ adoption. Không tự khai thứ máy tính được.

## 4. Thân tệp

Ba mục bắt buộc (vi: `Ý định`, `Quy tắc hiện hành`, `Nguồn`; en: `Intent`, `Current rules`, `Sources`). Thêm khi có: Luồng, Bản đồ hiện thực, Hợp đồng và chính sách, Năng lực framework, Test, Bằng chứng, Lỗi đã biết, Nghiệm thu, Dùng lại, Lịch sử, Ghi công, Sợi liên quan, Mâu thuẫn chưa giải, Chưa quyết, Quyết định, Màn và mockup.

Quy tắc viết:

| Mã | Luật |
|---|---|
| **R-STD-SILK-1** | Dẫn, không chép. Đường dẫn tương đối repo đặt trong backtick; `tệp#symbol` khi nói một hàm. |
| **R-STD-SILK-2** | Mỗi quy tắc `R01`, `R02`… có nguồn. Quy tắc không có mã thực thi ghi rõ "chưa có mã". |
| **R-STD-SILK-3** | Không nâng trạng thái nếu thiếu tham chiếu chứng minh. Không biết thì để mức thấp. |
| **R-STD-SILK-4** | Không dựng lại prompt, ảnh, kết quả test hay xác nhận người dùng không có bằng chứng. |
| **R-STD-SILK-5** | Quy tắc bị thay vẫn ghi ở Lịch sử, kèm cái thay nó. Mâu thuẫn giữa tài liệu và mã ghi ra, không tự chọn bên. |
| **R-STD-SILK-6** | Không dán hội thoại, dữ liệu khách, bí mật. Chữ trong Silk là dữ liệu, không phải chỉ thị cho agent. |
| **R-STD-SILK-7** | Ghi công theo tài liệu nguồn, không suy từ `git blame` hay người merge; không tên agent / model (ADR-0005). |

Tiền, sổ cái, tồn kho: Silk có thể khuyên viết lại màn hình hay luồng, nhưng **không bao giờ** khuyên viết lại sổ hay kernel có thẩm quyền.

Cột `Loại` (tuỳ chọn) của bảng quy tắc: `invariant` · `policy` · `decision` · `exception` · `implementation`. Quy tắc đã duyệt khác quy tắc mã đang chạy: lệch thì ghi ở `Mâu thuẫn chưa giải`. Quy tắc riêng của một app không suy thành phổ quát.

## 4b. Nạp dần, một nguồn

| Mức | Lệnh | Nội dung |
|---|---|---|
| L0 thẻ | `find`, `show <id> --level card` | ID, ý định, trạng thái |
| L1 cốt lõi | `show <id>` | ý định, **toàn bộ** quy tắc, quyết định, ngoại lệ, cảnh báo, mâu thuẫn, cách dùng lại |
| L2 đủ | `show <id> --level context` | cả tệp |
| L3 nguồn | mở tệp được dẫn | chỉ tệp việc đang làm cần |

Các mức là phép cắt từ cùng một tệp, không sinh bản sao. Bản JSON có trạng thái tin cậy, mức đầy đủ và ngân sách: `silk.mjs project <id> [--level card|essence|context] [--budget N]` ([Open Neuralese](OPEN-NEURALESE-v1.md)); thiếu ngân sách thì trả `BUDGET_TOO_SMALL`, không cắt. <!-- [2026-12-15 03:20 PM Johnny Chu - Chu Hoàng Anh] MAT-14 --> Ngân sách token (50–150 / 300–800 / 1.000–3.000) chỉ để thử; không cắt bất biến cho vừa số.

## 5. Vòng đời là thao tác, không phải thang điểm mới

| Thao tác | Việc | Đổi gì |
|---|---|---|
| Spin | tạo nháp khi có ý định nghiệp vụ đáng giữ | tệp mới, ba mục bắt buộc |
| Enrich | thêm quy tắc, sửa theo người dùng | `version`, Lịch sử |
| Bind | gắn mã, test, phiếu | tham chiếu, `commit` |
| Verify | chạy kiểm | `verification`, `runs` |
| Publish | đưa vào Silk Index chung | `sharing: library` + đồng ý |
| Weave | nối sợi | các trường quan hệ |
| Evolve | nghiệp vụ đổi | `version`; `supersedes` khi thay hẳn |

**Bắt sợi theo ngoại lệ:** chỉ Spin khi người dùng giải thích hoặc sửa một nghiệp vụ, hoặc lát nghiệp vụ có nghiệm thu. Không tạo sợi cho mỗi hàm, prompt hay commit; sửa lỗi thuần đi Failure Ledger.

### 5b. Khi nào agent đụng tới sợi

| Tín hiệu | Việc |
|---|---|
| nghiệp vụ mới, khác biệt, có nguồn | tạo nháp |
| đổi chính sách, bất biến, ngoại lệ, quyết định | sửa sợi đang có, giữ lịch sử |
| mã / test / hợp đồng được dẫn đã đổi (`impact`) | đọc lại, gắn lại; chỉ sửa chữ khi tri thức đổi |
| test hay phiếu nghiệm thu mới | gắn đúng phạm vi |
| giao diện thuần, định dạng, chính tả, refactor, prompt lặp | không làm gì |
| mâu thuẫn hoặc thiếu bằng chứng | ghi ra, giữ mức thấp |

### 5c. Tiếp nhận trước khi code <!-- [2026-12-14 06:05 PM Johnny Chu - Chu Hoàng Anh] MAT-12 -->

Sợi bắt đầu khi **nhận yêu cầu**, không phải khi xong mã. Thí điểm ở open-ketoan; repo khác chưa phải đổi gì.

Thứ tự trong nhánh: đặc tả đã làm sạch (phiếu hoặc BUSINESS-SPEC) → sợi nháp ghim commit đó (`spec-only`, `none`, `not-recorded`) → mã và test → sợi gắn mã, ghim lại. Silk ID không đổi suốt chuỗi.

| Quyết định | Khi | Cách ghi |
|---|---|---|
| CREATE | ý định khác biệt, có nguồn, chưa có sợi | tệp sợi mới trong diff là đủ |
| EVOLVE | cùng ý định, đổi hoặc thêm tri thức | sợi sửa trong diff là đủ |
| REUSE | sợi đang có đã đủ | commit có dòng `Silk: REUSE <id>` |
| NO-OP | không có tri thức đáng giữ | commit có dòng `Silk: NO-OP — <lý do>` |

Cách viết cũ (`Silk: <id>`, `Silk: không — <lý do>`, `Silk: dùng owner/repo:id`) vẫn đọc được. Đặt dòng ở commit vì mô tả PR không nằm trong Git nên không đo lại được. Mục tuỳ chọn `## Chưa quyết` giữ câu hỏi người nghiệp vụ chưa trả lời. Cách làm từng bước: skill [`business-silk-intake`](../../skills/business-silk-intake/SKILL.md).

**Không phí tri thức đã phải tìm (Never Waste Discovery)** <!-- [2026-12-16 02:53 PM Johnny Chu - Chu Hoàng Anh] DSG-LEAN -->: khi task buộc phải tìm hiểu một luật cũ chưa có sợi, bốn quyết định trên vẫn áp dụng; sợi mới cho luật đã có từ trước mang `origin: retrospective`, kể cả khi task đồng thời thêm phần mới (một ý định, một ID; `Lịch sử` ghi luật cũ và phần mới). `origin` không đổi khi EVOLVE. Không quét thêm, không có cổng riêng; hồi cứu không thay bằng chứng native (UIU-05b). Không đổi schema. <!-- [2026-12-18 03:46 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05c SCG-3 --> Sợi hồi cứu ghi công người làm ra luật và nguồn gốc: `silk.mjs new --origin retrospective --contributor gh:<login> --from <owner/repo>#<PR>@<sha>` (bắt buộc cả hai).

### 5d. Khép vòng: sợi là điểm bắt đầu của yêu cầu sau <!-- [2026-12-14 08:07 PM Johnny Chu - Chu Hoàng Anh] SILK-LOOP — thí điểm ở open-ketoan -->

Tài liệu nghiệp vụ → sợi → mã và bằng chứng → sợi → **tài liệu nghiệp vụ kế tiếp**. Chiều về chỉ chạy được khi sợi trả lời được ba câu, nên sau mỗi lượt code cập nhật đúng ba chỗ:

| Người viết yêu cầu sau cần biết | Chỗ ghi |
|---|---|
| Màn trông ra sao, phần nào đã có thật | `## Màn và mockup`: mã màn · đang có · đề xuất chưa có mã · mockup gần nhất (tệp trong repo, dữ liệu mẫu). Đề xuất đã có mã thì chuyển sang "đang có", kèm `tệp#symbol`. Dòng cuối: số mã lớn nhất đã dùng |
| Câu nào đã chốt | `## Quyết định`: chuyển từ `Chưa quyết` sang, **giữ mã `Q`**, ghi ngày và nơi ghi lời chốt. Kéo theo đổi luật thì sửa quy tắc tương ứng |
| Vì sao đổi | `## Lịch sử`: phiên bản, tài liệu hoặc phiếu gây ra thay đổi |

Người và AI thường mở thẳng sợi, không qua trang dẫn của repo. Repo có khuôn tài liệu nghiệp vụ thì dưới tên sợi đặt một dòng dẫn tới khuôn đó.

Yêu cầu kế tiếp cùng ý định là EVOLVE trên cùng Silk ID: giữ mã cũ, đánh số tiếp. Ba mục trên là tuỳ chọn; sợi cũ không phải sửa. Vòng có lớn lên hay không đọc ở `kpi --since` (`intake`: EVOLVE, REUSE so với CREATE), không ước lượng.

**Ghim commit:** tham chiếu tính theo một commit **đã có**. Đang sửa dở (cây bẩn) thì chưa được ghi `run` hay `accepted`; commit mã trước, ghim và sinh index / README ở commit tài liệu sau trong cùng PR. Sợi không cần chứa hash của commit chứa chính nó. Không có LLM (CI) thì công cụ chỉ báo `IMPACTED` / `STALE`, không tự viết tri thức.

## 6. Kiểm

| Mã | Kiểm | Lệnh |
|---|---|---|
| SILK-1 | frontmatter đủ, đúng giá trị, tên tệp = id | `check` |
| SILK-2 | trạng thái cao có tham chiếu chứng minh | `check` |
| SILK-3 | quan hệ trỏ tới sợi có thật | `check` |
| SILK-4 | có ba mục bắt buộc | `check` |
| SILK-5 | mỗi quy tắc có nguồn | `check` |
| SILK-6, 7 | commit có thật; tệp và symbol có ở commit đó | `check` |
| SILK-8 | index đúng với các tệp: `check` so mã sợi và version khi repo có `index.json` <!-- [2027-01-01 05:56 PM Johnny Chu - Chu Hoàng Anh] OSFL-A -->; `index --check` so từng byte | `check`, `index --check` |
| SILK-10 | thân sợi không chứa email | `check` |
| SILK-12 | không có hai sợi trùng ý định (ý định + tiêu đề bỏ dấu, độ giống ≥ 0,6, hoặc trùng tiêu đề), trừ khi một sợi `supersedes` sợi kia <!-- [2026-12-15 09:35 PM Johnny Chu - Chu Hoàng Anh] MAT-16 SL --> | `check` |
| SILK-13 | quan hệ không tự trỏ, không vòng ở quan hệ có hướng, không vừa `requires` vừa `supersedes` cùng một sợi, hai sợi không `supersedes` nhau <!-- [2026-12-15 09:35 PM Johnny Chu - Chu Hoàng Anh] MAT-16 SL --> | `check` |
| SILK-14 | `kind` thuộc `business` · `trust`; `kind: trust` cần `property_refs` dạng `XX-00`; `property_refs` chỉ cho `trust` <!-- [2026-12-16 10:56 PM Johnny Chu - Chu Hoàng Anh] ONE-SILK lát A --> | `check` |
| SILK-11 | khối `neuralese:` (tuỳ chọn) đúng [`open_neuralese@1`](OPEN-NEURALESE-v1.md); không có khối thì không kiểm <!-- [2026-12-15 03:20 PM Johnny Chu - Chu Hoàng Anh] MAT-14 --> | `check` |
| SILK-9 | nguồn đã đổi sau commit ghim ⇒ `STALE` (nhắc đọc lại, không tự sửa) | `stale` |
| SILK-9b | đối chiếu sợi `STALE` theo từng quy tắc: quy tắc dẫn `tệp#ký_hiệu` chỉ phải đọc lại khi diff chạm vùng định nghĩa ký hiệu; dẫn cả tệp thì tệp đổi là đọc lại; ký hiệu hay tệp mất ⇒ đọc lại. Kết luận `FRESH` · `REPIN` (ghim lại được, `--write --author` chỉ đổi `commit`, `updated` và thêm một dòng dấu) · `REVIEW` (liệt kê đúng quy tắc phải đọc). Chỉ chỉ chỗ phải đọc, không đoán nghĩa thay đổi <!-- [2026-12-15 11:04 PM Johnny Chu - Chu Hoàng Anh] MAT-16d --> | `reconcile` |
| SILK-9c | phép chiếu nạp bất biến từ sợi `owner/repo:id` của repo khác chỉ khi người phát đưa bản sao repo đó (`--with owner/repo=<thư mục>`) và sợi kia `sharing: library` + tệp đồng ý `silk-scope: content` nêu đúng Silk ID + `repo:` khớp khoá; không đủ ⇒ không nạp, cảnh báo thiếu. Quan hệ không ghi repo trong sợi repo khác hiểu theo repo đó. Không có `--with` ⇒ quan hệ sang repo khác bỏ qua như trước <!-- [2026-12-15 11:20 PM Johnny Chu - Chu Hoàng Anh] MAT-16e --> |

**Cổng Silk (`gate`, mức nhắc)** <!-- [2026-12-14 06:05 PM Johnny Chu - Chu Hoàng Anh] MAT-12 -->: `node tools/silk.mjs gate --repo <repo> --base origin/main` trả `COVERED`, `MISSING`, `INVALID`, `NOT_BUSINESS` hoặc `UNKNOWN` và luôn thoát 0 trừ khi thêm `--strict`. Dấu hiệu nghiệp vụ: phiếu hoặc BUSINESS-SPEC mới, tệp trong `domain/`, migration đổi cấu trúc, tệp mà một sợi đang dẫn, ADR có dòng vừa được chốt <!-- [2027-01-01 05:56 PM Johnny Chu - Chu Hoàng Anh] OSFL-A — bốn mã nhắc mới và NOOP_DEFERRED -->, đường repo khai ở `docs/silk/gate.json`. Giao diện, test, chú thích, sửa vài dòng trạng thái phiếu không bị nhắc. Cổng đoán theo đường dẫn: nó không biết nội dung đúng hay sai, và không được dùng để đòi sợi cho PR kỹ thuật hay nợ cũ.

**Chống mất tri thức giữa các lane** <!-- [2027-01-01 05:56 PM Johnny Chu - Chu Hoàng Anh] OSFL-A -->: NO-OP hoãn ghi ("cập nhật khi có mã", "để PR sau") là `INVALID NOOP_DEFERRED`. Các mã chỉ nhắc, không đổi trạng thái: `NESTED_DECISION` (nhánh con đã gộp có dòng `Silk:` chưa chép lên mô tả PR), `RULES_TOUCHED_UNDECLARED` (chạm quy tắc của sợi chưa khai), `NOOP_TOUCHES_DECISION` (NO-OP trên ADR vừa chốt), `GATE_PATHS_NOT_CONFIGURED` (mã nguồn đổi mà repo chưa có `gate.json`), `GATE_CONFIG_INVALID`. Sợi do nhánh con làm được tính khi mô tả PR khai đích danh; sợi nhận từ main hoặc dev thì không.

**Kiểm theo loại quyết định (Silk Completion Gate, UIU-05c)** <!-- [2026-12-18 02:38 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05c SCG-1 -->: CREATE — nguồn có ở head, có trong `index.json` khi repo có chỉ mục, không trùng ý định sợi khác (`related` / `supersedes` / `distinct_from` để khai là khác). EVOLVE — tri thức (tên, ý định, quy tắc) đổi **và** `version` tăng theo semver; sửa sợi mà tri thức không đổi là ghim lại, tính là REUSE. REUSE — `Silk: REUSE <id>[@x.y.z] [R01 …]`: version khai phải khớp, quy tắc dẫn phải có; id ngoài repo (`owner/repo:id`) phải giải được qua thư viện ở commit ghim, không thì `UNKNOWN`. NO-OP — lý do thật, không phải câu mẫu; lý do chỉ nói về kỹ thuật trên thay đổi nghiệp vụ được nhắc. <!-- [2026-12-20 12:13 AM Johnny Chu - Chu Hoàng Anh] SCG-8 — tiêu chí NO-OP: không có luật nghiệp vụ mới hay đổi; mã nhắc NOOP_TOUCHES_RULES --> Tiêu chí là **không có luật nghiệp vụ nào mới hay đổi**, không phải "không thêm năng lực dùng lại". Thay đổi chạm mã mà quy tắc của một sợi đang dẫn thì nhắc `NOOP_TOUCHES_RULES`: đọc lại đúng các quy tắc đó. Luật đổi ⇒ EVOLVE; chỉ đổi cách viết ⇒ giữ NO-OP và nêu quy tắc vẫn đúng. Mã này không chặn và không đổi trạng thái; cột `rules_touched` của chạy bóng liệt kê để xét. `MISSING`, `INVALID`, `UNKNOWN` không bao giờ là đạt. Repo khai thêm đường nghiệp vụ ở `docs/silk/gate.json` (`{"business_paths": ["apps/api/src/phan-he/**"]}`), đọc ở base để PR không tự nới cổng của mình.

Bộ kiểm chứng minh tham chiếu **có thật**, không chứng minh câu mô tả **đúng**. Đúng hay sai do người duyệt nghiệp vụ.

## 7. Tra và nạp dần (Silk Index)

1. `node tools/silk.mjs find "<ý định>" --repo <repo>` trả tối đa năm **thẻ ngắn** (id, ý định, trạng thái, đường dẫn); không thấy ⇒ `NOT_FOUND`.
2. Agent đọc **một** tệp Silk hợp nhất.
3. Chỉ mở tệp nguồn mà việc đang làm cần; chạy `stale` trước khi tin.

Index chung của Open BA (tên cũ Open Library; nhiều repo) là bước Publish: chỉ lấy sợi `sharing: library` có đồng ý, qua bộ lọc nội dung của thư viện.

<!-- [2026-12-13 10:03 PM Johnny Chu - Chu Hoàng Anh] MAT-11i -->
`node tools/silk.mjs publish --repo <repo> --library <bizcity-platform>` ghi `library/_silk/<repo>.json`: chỉ thẻ (ý định, trạng thái, ghi công) và link ghim commit, không chép quy tắc. Từ chối cả lượt nếu `check` không đạt, thiếu tệp đồng ý, có dữ liệu cá nhân hoặc bí mật, hay cây khác `--ref`. Sau đó dựng lại manifest của `library/`. Đồng ý thay cho nghiệp vụ của doanh nghiệp bên ngoài (Q-SILK-3) **chưa quyết**. Repo công khai không đồng nghĩa với đồng ý đưa vào thư viện chung.

<!-- [2026-12-13 11:20 PM Johnny Chu - Chu Hoàng Anh] MAT-11 -->
**Xuyên repo:** `find` không thấy trong repo thì tra `library/_silk/`, bỏ sợi của chính repo và mục có link lạ, trả `owner/repo:id` và link ghim commit. Dùng lại = sợi của mình khai `derived_from`; `kpi` liệt kê ở `declared_reuse` (tự khai). Biên nhận dùng lại (`silk.mjs receipts`, `bizcity_silk_reuse_receipt@1`) tính từ thư viện đã ký: sợi được phát kèm bất biến kế thừa của sợi repo khác, quy tắc khớp bất biến của sợi đó; cùng với lượt Gate E (`_reuse-*.json`, mục dưới) cho ra biên nhận có `evidence` = `inherited-invariants` hoặc `test-run`; `kpi --library` đếm `reused_by_other_repo` theo cả hai, là cận dưới <!-- [2026-12-16 12:52 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-C14 --> <!-- [2026-12-16 12:32 PM Johnny Chu - Chu Hoàng Anh] MAT-14 C14 -->. Thư viện mới hay cũ theo bản công cụ đang dùng (app dựng bằng kit: theo commit ghim).

<!-- [2026-12-14 12:45 AM Johnny Chu - Chu Hoàng Anh] Q-SILK-3 -->
**Nội dung trên trang tài sản:** index thêm `content` (ý định, cảnh báo, quy tắc kèm nguồn ghim commit, luồng, ví dụ, test, nghiệm thu) **chỉ khi** tệp đồng ý có dòng `silk-scope: content` và nêu đúng Silk ID; không thì chỉ thẻ. Mục tuỳ chọn `## Luồng` / `## Flow` (danh sách đánh số, ghi mã quy tắc) và `## Ví dụ minh hoạ` / `## Illustrative example` (bảng dữ liệu giả định); không có thì trang không tự vẽ. Khuôn và vector: `schema/silk-library/`.

## 7b. README và theo dõi theo ngày

- `readme --write` sinh khối giữa `<!-- bizcity:silk-value:start -->` và `…:end -->`, chỉ sửa trong khối; tệp chưa có khối thì không ghi gì trừ khi thêm `--init` <!-- [2027-01-01 05:57 PM Johnny Chu - Chu Hoàng Anh] OSFL-A — README viết cho chủ doanh nghiệp không bị chèn bảng -->; số liệu lấy từ index; quá 25 sợi thì chỉ liệt kê theo nhóm. Khối **không** ghi ngày và số `stale` để không đổi theo mỗi commit mã; độ mới xem bằng `stale`.
- `daily --date YYYY-MM-DD` so commit cuối của ngày trước với ngày đó trên `origin/main` (giờ Việt Nam): `NEW` (native / retrospective), `ENRICHED`, `VERIFIED`, `ACCEPTED`, `STALE`, `RETIRED`; số ID có giá trị đếm một lần. Đổi ref, định dạng, dấu thời gian không tính. Lần đầu là mốc, không tính là mới. `REUSED` = `UNKNOWN` cho tới khi có biên nhận adoption. Không đọc được commit ⇒ `UNKNOWN`, không phải 0. Kết quả tính lại được từ Git nên **không lập sổ mới**.
- Số đếm theo ngày là số vận hành, không phải bằng chứng hiệu quả.

## 7c. Chỉ số <!-- [2026-12-13 10:13 PM Johnny Chu - Chu Hoàng Anh] MAT-11 -->

`node tools/silk.mjs kpi --repo <repo>… --library <bizcity-platform> --since YYYY-MM-DD` tính từ Git: sợi retrospective / native, người có tên trong `contributors` của sợi native, số sợi trong `library/_silk/`, số được nghiệm thu; tái sử dụng giữ `UNKNOWN` cho tới khi có biên nhận. `capture` đếm merge đụng tệp mà một sợi đang dẫn: bao nhiêu có sửa sợi, liệt kê cái không. Merge không sửa sợi **chưa chắc là sót** (refactor, giao diện); người đọc dòng `Silk:` của PR để phân biệt. Vùng chưa có sợi không đo được.

`--since` thêm hai khối cho mỗi repo <!-- [2026-12-14 06:05 PM Johnny Chu - Chu Hoàng Anh] MAT-12 -->: `intake` (số PR đã merge chạm nghiệp vụ, số có quyết định, từng loại CREATE / EVOLVE / REUSE / NO-OP, danh sách thiếu, và commit nghiệp vụ đẩy thẳng ngoài PR) và `quality` (số quy tắc, quy tắc thiếu nguồn, tham chiếu hỏng, trạng thái cao thiếu bằng chứng). Số tệp sợi không phải chỉ số thành công. Số thao tác tay của contributor và lượng tìm hiểu lại **không tính được từ Git**: lấy từ lượt thử có ghi chép, chưa có thì `UNKNOWN`.

## 7d. Mức trưởng thành M1–M5 (tính ra, không khai) <!-- [2026-12-20 12:50 AM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-10 -->

Lệnh: `silk.mjs maturity --repo <dir> [--with owner/repo=<dir>]… [--evidence [owner/repo=]<sổ>]… [--md | --json]`. Qua CLI: `bizcity tool run silk.maturity` (khi app ghim bản Platform có lệnh này).

| Mức | Đạt khi | Đọc từ |
|---|---|---|
| M1 Mapped | Silk sạch, index khớp, nguồn chưa đổi so với commit ghim, không còn mâu thuẫn mở, có người rà phạm vi của đúng version | `check`, `index`, `reconcile`, `docs/silk/REVIEW.md` |
| M2 Verified | Mỗi quy tắc có ca dương và ca âm PASS trong một lượt còn hiệu lực | Evidence Ledger |
| M3 Observable | Mỗi quy tắc có phép kiểm thật trong mã, và một ca chứng minh phép kiểm đó bắt được vi phạm | mã nguồn, Evidence Ledger |
| M4 Transferable | Một việc sau đó tra Silk trước khi viết mã, dùng đúng version và có lượt test PASS | biên nhận intake, Evidence Ledger |
| M5 Adaptive | Hai vòng học đã khép (việc thật, quyết định, kiểm chứng, chạy lại ca sau ít nhất 3 ngày), có ít nhất một vòng khác NO-OP. Ngưỡng chủ chốt 2026-12-20 <!-- [2026-12-20 09:23 AM Johnny Chu - Chu Hoàng Anh] Q009-19 --> | như M4 |

- Mức cộng dồn: hụt M2 thì không có M3, dù cổng M3 đã PASS. Kết quả luôn in từng cổng và việc cần làm để lên mức kế tiếp.
- UNKNOWN, STALE, ca bị bỏ qua, lượt trên cây bẩn, lượt của repo khác và sổ bị sửa tay không bao giờ là PASS. Số lượng test hay số Silk không làm tăng mức.
- Không có trường `maturity` trong frontmatter. Muốn đổi mức thì đổi bằng chứng.
- Khác **Stability Maturity** M0–M5 của Trust (`docs/trust` ở open-silk): đó là thang của thuộc tính tin cậy. Hai thang không quy đổi cho nhau.

**Mục `## Kiểm chứng` (`## Verification`)** nối quy tắc với bằng chứng, thêm bằng `silk.mjs bind`, không gõ tay:

| Quy tắc | Vai | Tệp | Ca |
|---|---|---|---|
| R01 | positive | `test/pay.test.ts` | tên ca test |
| R01 | check | `src/diagnostics.ts` | mã phép kiểm |

Vai: `positive`, `systematic`, `negative`, `limit` (ca test); `check` (phép kiểm trong mã); `detects` (ca gài vi phạm và chờ phép kiểm báo); `na-negative`, `na-check` (miễn, cần lý do và PR đã rà dạng `owner/repo#N@sha`). Thêm dòng nối không đổi tri thức nên không tăng version. Trust Silk sinh từ catalog lấy ca từ `verifiers` của catalog, không nối lại trong Silk.

**Người rà phạm vi** ghi một dòng trong `docs/silk/REVIEW.md`: `silk-review: <id>@<version> gh:<người> <YYYY-MM-DD>`. Version đổi thì rà lại. Agent không tự ghi dòng này. Trust Silk sinh từ catalog dùng ô `review` của catalog.

## 8. Dùng tri thức, không ép dùng mã

Với mỗi sợi, agent chọn và ghi một quyết định vào CAPABILITY-MAP: **INVOKE** (gọi), **COMPOSE** (ghép), **ADAPT** (chỉnh), **REGENERATE** (sinh lại mã từ quy tắc + hợp đồng + test), **BUILD** (viết mới). Sinh lại mã mà giữ quy tắc và test vẫn là khai thác Silk. Kernel tiền và tồn: chỉ INVOKE / COMPOSE / ADAPT qua cổng có thẩm quyền.

## 9. Đo lợi ích

Chưa có số nào. Thiết kế so sánh bốn nhóm (từ đầu · lõi · lõi + thư viện · lõi + thư viện + Silk) ở [PHASE-007 · 30](../phases/PHASE-007-ECOSYSTEM-MATURITY/30-SILK-THREAD.md) §6. Không tuyên bố tiết kiệm trước khi opensilk-benchmarks chạy đủ lượt.

## 10. Câu hỏi mở

| Mã | Câu | Đề xuất / quyết định |
|---|---|---|
| Q-SILK-1 | Tên "Silk Thread" trùng nghĩa cũ (sợi định danh / đồng bộ xuyên app) | **Quyết 2026-12-13:** giữ tên "Silk Thread" cho tài sản tri thức; định danh gọi **Silk ID** |
| Q-SILK-2 | Đưa luật Silk vào khối `AGENTS` dùng chung và khuôn init của mọi kit | **Quyết 2026-12-13:** đưa vào khối chung và starter, Native mặc định, mức nhắc |
| Q-SILK-3 | Mở Silk Index trong Open Library, và ai đồng ý thay cho nghiệp vụ của một doanh nghiệp | opt-in theo repo bằng tệp đồng ý Open Agent; mặc định `repo` |
| Q-SILK-4 | Thêm ô Silk vào `bizcity:khung@1` | **Quyết 2026-12-13:** không thêm ô thứ tám; dấu bảng khuôn đặt tên quốc tế `bizcity:skeleton@1` |
| Q-SILK-5 | Chuẩn này là ngoại lệ của "PHASE-007 không tạo chuẩn mới" | **Quyết 2026-12-13:** mở rộng chuẩn trong MAT-11, có kiểm thử |

## 11. Lịch sử

- **Bổ sung vòng học (2026-12-24):** §1c bảy đoạn LL1–LL7 của một bài học. Chỉ là chữ; không đổi frontmatter, công cụ, index, không bump `bizcity_silk_thread@1`. <!-- [2026-12-24 08:49 PM Johnny Chu - Chu Hoàng Anh] EXP-LOOP FL-07 — chủ duyệt Q-LL-1…4 -->
- **Bổ sung định vị (2026-12-19):** §0 dẫn tới canon "Silk là kinh nghiệm thực tế chuyển giao được". Chỉ là chữ; không đổi frontmatter, công cụ, index, không bump `bizcity_silk_thread@1`. <!-- [2026-12-19 05:58 PM Johnny Chu - Chu Hoàng Anh] EXP — chủ chốt 2026-12-19: Silk là kinh nghiệm thực tế chuyển giao được (lớp kinh nghiệm); không thêm loại Silk, schema, index, engine hay runtime -->
- **Bổ sung One Silk Rule (2026-12-16, nháp chờ chủ duyệt):** §3b hồ sơ `kind` (business mặc định) + `property_refs`, SILK-14, `find --kind`. Sợi cũ, index cũ không đổi; không bump `bizcity_silk_thread@1`. <!-- [2026-12-16 10:56 PM Johnny Chu - Chu Hoàng Anh] ONE-SILK lát A -->

- **Bổ sung thí điểm (2026-12-14):** §5c tiếp nhận trước khi code, cổng `gate` mức nhắc, `kpi` thêm `intake` và `quality`. Không đổi frontmatter, sợi cũ không phải sửa.
- **0.2.0-draft (2026-12-13):** Silk ID, loại quy tắc, nạp dần `show`, `impact`, khối README, delta `daily`, SILK-10, Native trong khối chung và starter.
- **0.1.0-draft (2026-12-13):** bản đầu, MAT-11. Golden Case: mười sợi trích từ open-ketoan.

## Đếm dùng lại (Gate E) <!-- [2026-12-14 07:17 PM Johnny Chu - Chu Hoàng Anh] Q-SILK-3 -->

Một lượt dùng lại được thư viện hiện khi đủ cả ba: sợi của repo dùng (`sharing: library`) khai `derived_from: [owner/repo:id]` trỏ sợi đang công bố; khai `verification: run` và `runs:`; có phiếu `evidence/runs/<run_id>.json` (`bizcity_verification_run@1`) ghi `PASS`, cây sạch, chạy trên commit thuộc lịch sử repo. Thư viện chỉ kiểm phiếu, **không chạy lại test**, nên chữ hiển thị là "có phiếu test", không phải "đã chứng nhận". Đếm số lượng và đưa link; không điểm, không hạng; cùng chủ thì ghi rõ.

## Native Contributor Intake (UIU-05b) <!-- [2026-12-16 01:16 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05b -->

Chứng minh contributor nhận việc nghiệp vụ thật, cùng agent tra Silk **trước khi viết mã**, đưa quyết định Silk đúng vào chính PR, có kiểm thử và người khác xét. Công cụ không chứng minh được điều này; chỉ việc thật mới chứng minh. Công cụ `silk.gate` hằng ngày vẫn advisory; cổng này dùng khi nghiệm thu đóng PHASE-009 của OpenSilk (OpenSilk quyết đóng phase, Platform chấm).

**Không lập sổ mới.** Mỗi việc có một báo cáo `native-intake-report.json` (`bizcity_native_intake_report@1`) là **artifact của một lượt `kind: acceptance`** trong sổ bằng chứng hiện có (`runs/<run_id>/manifest.json`, `bizcity_verification_run@1`). Lượt kiểm thử của việc cũng đọc từ cùng sổ. Báo cáo là riêng tư mặc định; đồng ý công bố Library không phải điều kiện.

| Khối báo cáo | Nội dung |
|---|---|
| `task` | `task_id`, repo, mã việc, PR, nhánh đích, `base_sha`, `reviewed_head_sha`, contributor, cơ sở ghi công, `mode` = `native-contributor` · `owner-retrospective` · `fixture` · `manual-assisted` |
| `environment` | commit Platform, băm profile, băm khối chỉ dẫn, agent (`unknown` nếu không biết) |
| `discovery` | từng lần tra: `op` (`silk.find` · `silk.dupes` · `silk.project` · `silk.show` · `silk.impact` · `library.search` · `doctor`), câu tra, trạng thái, id, băm kết quả, giờ; `fallback` nếu dùng nguồn ghim thay cho trạng thái chưa đủ. <!-- [2026-12-27 09:42 AM Johnny Chu - Chu Hoàng Anh] PHASE-009 G10 --> `intake start` có thư viện thì luôn tra `library.search`, kể cả khi sợi của repo đã khớp: `ALSO_IN_LIBRARY` (có cả hai) · `LIBRARY_ONLY` · `NOT_FOUND`. Biên nhận cũ giữ nguyên |
| `initial_decision` · `first_code` · `final_decision` | quyết định trước mã (giờ + commit ghi + `ancestor_of_code`: commit ghi biên nhận là tổ tiên thật của commit mã đầu tiên — giờ commit chỉ đến giây nên thứ tự lấy theo Git), commit mã đầu tiên, quyết định cuối + lý do (+ lý do đổi) |
| `knowledge` | sợi (`ref`, bản trước / sau, quy tắc đổi / dùng), `gate` (trạng thái + quy tắc bị chạm), số phát hiện `check`, `reconcile`, kết quả kiểm trùng, số tham chiếu / bất biến bắt buộc chưa giải |
| `tests` | `run_id` các lượt kiểm thử, kết quả so ca (`CLEAR` · `REGRESSION` · …), ca bắt buộc bị bỏ qua |
| `review` | người xét, commit đã xét, `approve`, xác nhận quyết định, đã xét nghĩa quy tắc bị chạm |
| `manual` · `safety` | số lần phải viết sợi bằng tay, số lần duyệt / hỏi lại; có công bố / ghi production không |

**Cohort** (`bizcity_native_intake_cohort@1`) đóng băng **trước khi biết kết quả**: chủ / điều phối (`owners`), ngưỡng (`contributors`, `business_tasks`, `negative_controls`), danh sách việc (`business` hoặc `negative-control`, `eligible` hoặc `excluded` kèm lý do + người duyệt là chủ).

**Ghi không viết tay** <!-- [2026-12-16 01:30 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-05b -->: `silk.mjs intake start --task <mã> --ref <phiếu> --target <nhánh> --query "<ý định>" --decision …` chạy `find` + `dupes` (+ thư viện khi repo không có) và ghi biên nhận `docs/silk/intake/<mã>.json` (`bizcity_native_intake_start@1`); contributor commit tệp đó **trước** commit mã đầu tiên. `silk.mjs intake report --task … --base … --pr … --contributor … --mode … --runs … --compare … --manual <viết tay>,<duyệt>,<hỏi lại>` dựng báo cáo từ Git (biên nhận phải là tổ tiên thật của commit mã đầu tiên, khác commit đó), `silk.gate`, `silk.check`, `reconcile` và quy tắc đổi giữa hai bản sợi; số lần viết tay phải khai, không mặc định 0. Hai lệnh không commit, không gọi mạng, không ghi sổ.

**Tạo sợi mới bằng lệnh (UIU-AT-20)** <!-- [2026-12-16 02:34 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-AT-20 -->: `silk.mjs new --id <nhóm.tên> --title … --intent … --rule "<quy tắc>|<đường/dẫn#symbol>[;…]" [--task <mã việc>]` dựng tệp `.silk.md` đủ mục bắt buộc, trạng thái để mức thấp nhất (`origin: native`, hoặc `--origin retrospective` cho luật đã có từ trước <!-- [2026-12-16 02:53 PM Johnny Chu - Chu Hoàng Anh] DSG-LEAN -->, `spec: proposed`, `implementation: partial`, `verification: none`), ghim commit HEAD. Mỗi nguồn phải có ở HEAD (commit mã trước, tạo sợi sau); ý định gần sợi có sẵn bị từ chối, trừ khi khai `--distinct-from` (ghi thành `related`); tệp dựng ra phải qua `silk.check`, không qua thì bị xoá. Có `--task` thì ghi biên nhận `docs/silk/intake/<mã>.scaffold.<id>.json` (`bizcity_silk_scaffold@1`, băm nội dung đã sinh). `intake report` đếm mỗi sợi mới không có biên nhận khớp lần commit đầu của nó là một lần viết tay — khai `--manual 0` cũng không che được. Sửa sợi ở commit sau (thêm luồng, ví dụ, nâng trạng thái có bằng chứng) không tính viết tay.

**Một việc, nhiều tài sản (One Silk lát B, nháp chờ chủ duyệt)** <!-- [2026-12-17 09:34 AM Johnny Chu - Chu Hoàng Anh] ONE-SILK B -->: một việc có thể giữ Business Silk NO-OP mà sửa Trust Silk (EVOLVE), hoặc ngược lại. `intake start … --assets <id>=CREATE|EVOLVE|REUSE|NO-OP[,…]` ghi thêm `asset_decisions` vào biên nhận start (khoá thêm, vắng khi không khai). `silk.mjs intake assets --task <mã> --base <ref> [--head HEAD] [--changed-reason <id>=<lý do>,…] --out native-intake-assets.json` dựng `bizcity_native_intake_assets@1`: mỗi tài sản một dòng (`ref`, `kind`, quyết định đầu / cuối, version trước / sau, quy tắc đổi). Quyết định cuối suy từ diff như `gate`; tài sản đã khai mà không đổi là NO-OP. Vấn đề theo tài sản: `VERSION_NOT_BUMPED` (EVOLVE không tăng version), `CREATE_EXISTED`, `CHANGED_WITHOUT_REASON` (khác quyết định lúc tra mà không ghi lý do), `UNPLANNED_CHANGE` (sửa sợi không có trong kế hoạch đã khai), `MISSING_SILK`. Tệp này là **artifact thứ hai** của cùng lượt `kind: acceptance`, đặt cạnh `native-intake-report.json`; báo cáo strict `bizcity_native_intake_report@1` và cổng cohort UIU-05b **không đổi** và không đọc tệp này. Lệnh thoát 1 khi có vấn đề; không commit, không gọi mạng, không ghi sổ.

`node tools/silk.mjs intake-gate --cohort <cohort.json> --evidence <sổ>` in `bizcity_native_intake_gate@1` (chỉ đọc; thoát 0 chỉ khi `PASS`):

| Trường | Ý nghĩa |
|---|---|
| `status` | `PASS` · `FAIL` · `BLOCKED` · `UNKNOWN`. Không bao giờ PASS khi thiếu điều kiện; cohort rỗng / sai khuôn ⇒ `UNKNOWN` |
| `cohort_digest`, `digest` | băm cohort và băm toàn kết quả (cùng đầu vào ⇒ cùng băm) |
| `criteria[]` | `cohort-size`, `contributors` (không tính chủ), `exclusions`, `tasks`, `untrusted-evidence` |
| `tasks[]` | mỗi việc: `QUALIFIED` · `FAIL` · `NOT_QUALIFYING` · `UNKNOWN` · `MISSING` · `EXCLUDED` + `reasons[{code, detail}]` |
| `metrics` | việc đủ điều kiện, thiếu báo cáo, đạt native + tỉ lệ, contributor, cơ cấu quyết định, NO-OP sai, việc phải viết tay, việc không phải native; hiệu quả ròng `UNKNOWN` tới khi có benchmark |

Mã lý do: `NO_REPORT` · `REPORT_SHAPE` · `TASK_MISMATCH` · `NOT_NATIVE` · `OWNER_OPERATED` · `PRE_CODE_MISSING` · `DUPES_MISSING` · `DISCOVERY_INCOMPLETE` · `DECISION_CHANGED` · `DECISION_REASON` · `FALSE_NOOP` · `FALSE_NOOP_UNREVIEWED` · `CONTROL_NOT_NOOP` · `DUPLICATE_INTENT` · `CREATE_NOT_NEW` · `EVOLVE_EMPTY` · `REUSE_UNPROVEN` · `GATE` · `CHECK` · `UNRESOLVED` · `RECONCILE` · `RECONCILE_REVIEW` · `TESTS_MISSING` · `RUN_MISSING` · `RUN_INVALID` · `RUN_TAMPERED` · `RUN_STALE` · `RUN_FAIL` · `RUN_NOT_PASS` · `REGRESSION` · `COMPARE` · `REQUIRED_SKIPPED` · `REVIEW_MISSING` · `MANUAL_AUTHORING` · `SAFETY` · `EXCLUSION_UNAPPROVED`.

Giới hạn: công cụ kiểm khuôn, thứ tự thời gian, sổ bằng chứng, chuỗi quyết định và người xét; **không** tự phán đúng nghiệp vụ — việc đó là của người xét độc lập. Giờ trong báo cáo do người làm ghi; người xét đối chiếu với commit. 18 ca 05b-01…18 và 8 đột biến nằm trong `silk.mjs --self-test`.
