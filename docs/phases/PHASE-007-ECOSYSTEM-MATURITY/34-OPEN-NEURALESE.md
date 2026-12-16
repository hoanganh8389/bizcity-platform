# 34 · MAT-14 — Open Neuralese: Native Silk Integration (kiểm kê, phase, bằng chứng)

<!-- [2026-12-15 03:19 PM Johnny Chu - Chu Hoàng Anh] MAT-14 — mở theo đề bài "Open Neuralese — Native Silk Integration" của chủ (15/12/2026) -->

> **Nguồn yêu cầu:** `OPEN-NEURALESE-NATIVE-SILK-INTEGRATION.md` (đề bài của chủ, 15/12/2026; không chép vào repo). Định hướng chủ đã đồng ý; chi tiết là đề xuất.
> **Chuẩn:** [`open_neuralese@1`](../../standard/OPEN-NEURALESE-v1.md) (nháp) · **Nơi đặt mã:** [ADR-0007](../../adr/ADR-0007-open-neuralese-o-platform.md) (chấp nhận 2026-12-15) · **Bằng chứng:** [`ledger/neuralese/`](../../../ledger/neuralese/)
> **Trạng thái:** ◐ — ON-00 xong; ON-01, ON-02 ĐẠT; ON-03, ON-04 ĐẠT; ON-05 chạy trên bizcity.vn; ON-06 ĐẠT về phát hành và ghim (chưa đo tác dụng); ON-07 chờ ngân sách; ON-08 ĐẠT về adapter — 7/7 loại (§3); thư viện ON-05 mới giao `business-silk`. ON-09 ĐẠT cho `workflow` — chạy trên bizcity.vn (thư viện `@2`, `?view=workflow`). <!-- [2026-12-15 07:51 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-09 --> <!-- [2026-12-15 07:05 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-09 --> <!-- [2026-12-15 06:01 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-08d --> <!-- [2026-12-15 05:51 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-08c --> <!-- [2026-12-15 05:39 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-08b --> <!-- [2026-12-15 04:39 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-04 ON-05 --> <!-- [2026-12-15 03:35 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-05 -->

## 1. ON-00 — hiện trạng (đọc `origin/main` ngày 15/12/2026)

| Repo | Commit | Ghi chú |
|---|---|---|
| bizcity-platform | `6b23649` | 0 PR mở. `npm test` (50 lệnh) đạt khi chạy từng lệnh; gọi qua npm trên máy dev Windows thoát 127 (lỗi shell của npm, không phải mã) |
| open-silk | `dfeca6a` | 0.8.2; không có công cụ Silk; 0 chỗ "neuralese"; 4 PR mở, không PR nào đụng Silk |
| open-ketoan | `ccaeb69` | 11 sợi (3 implemented, 5 partial, 3 spec-only; nghiệm thu: 8 not-recorded, 2 pending, 1 mixed, 0 accepted); `check` 0 phát hiện |
| tracking-open-library | `8eff32a` | plugin 0.15.0; REST `bizcity-library/v1` (search, agent/search, assets); Silk chỉ có trang HTML |
| agentless-skill | `6a0d132` | v0.1.0; tra Open Library ở `references/knowledge.md` qua `library-agent.mjs`; chưa nhắc Silk |
| opensilk-benchmarks | `df70538` | harness có (`run.mjs`, `tokens.mjs`); 3 lượt thật (LI-0…2); nhánh D "lõi + thư viện + Silk" chưa có |

Số 11 sợi khác số 8 của đợt công bố đầu ([30 §6g](30-SILK-THREAD.md)): `library/_silk/open-ketoan.json` nay có 11 mục, mọi mục có `content`.

### 1b. Đã có — dùng lại, không xây lại

| Năng lực đề bài cần | Đã có ở đâu | Quyết định |
|---|---|---|
| Parser, kiểm khuôn, index, `find`, `stale`, `impact` | `tools/silk.mjs` | REUSE |
| Nạp dần L0 / L1 / L2 | `tools/lib/silk-report.mjs#show`, `ESSENCE` (tên mức: `card` / `essence` / `context`) | REUSE; xuất `ESSENCE` để Neuralese dùng cùng định nghĩa |
| Trích quy tắc có nguồn ghim commit | `tools/lib/silk-content.mjs#contentOf` | REUSE |
| Đồng ý, phạm vi nội dung, công bố | `silk-publish.mjs`, `CONSENT.md`, `silk-scope: content` | REUSE, không đổi |
| Tra xuyên repo | `silk-library.mjs#findLibrary` | REUSE |
| Tra symbol có bộ đánh giá | `tools/library-agent.mjs` (`bol_search@5`, hit@5 90 %, 46 ca) + bản PHP `TOL_Agent` | REUSE cho `function` / `contract` (ON-08) |
| REST công khai | tracking-open-library `bizcity-library/v1` | ADAPT ở ON-05 |
| Evidence Ledger | `bizcity_verification_run@1`, `verification-run-check.mjs` | REUSE (`ledger/neuralese/`) |
| Failure Ledger | `FAILURE-LEDGER-CANON`, `bizcity_failure_map@1` | REUSE cho `failure-knowledge` (ON-08) |
| Harness đo token / chi phí | opensilk-benchmarks `run.mjs`, `tokens.mjs`, `report.mjs` | REUSE ở ON-07 |
| Khối mô tả, envelope có trạng thái tin cậy, ngân sách | **chưa có** | NEW (`silk-neuralese.mjs`) |
| MCP / JSON / Markdown cho Silk, llms.txt | **chưa có** | NEW ở ON-05 |

### 1c. Nơi đặt mã

Đề bài muốn OpenSilk sở hữu engine. Mọi mã Silk đang ở bizcity-platform (không phụ thuộc npm); thêm package vào open-silk cần ADR, lockfile và chuỗi build do lane R giữ, và vẫn phải chép lại parser. Theo lối thoát §5.1 của đề bài: [ADR-0007](../../adr/ADR-0007-open-neuralese-o-platform.md) giữ **một bản** ở bizcity-platform, ghi điều kiện chuyển. **Chủ duyệt 2026-12-15.** <!-- [2026-12-15 03:25 PM Johnny Chu - Chu Hoàng Anh] MAT-14 — chủ duyệt 2026-12-15 -->

## 2. Tiêu chí ON-C ↔ ca kiểm

| ON-C | Nội dung | Ở đâu | Kết quả |
|---|---|---|---|
| C01 | v1 không đổi | ca ON-C01 + `check` open-ketoan cũ / mới cùng "11 tệp, 0 phát hiện" | ĐẠT |
| C02 | tất định, digest, schema | ca ON-C02 (5 ca) | ĐẠT |
| C03 | không mất quy tắc, ngoại lệ, mâu thuẫn, câu mở | ca ON-C03 + bench: 64 / 64 quy tắc, 0 mất | ĐẠT |
| C04 | ngân sách | ca ON-C04 (3 ca) | ĐẠT |
| C05 | stale, không tự nâng | ca ON-C05 (2 ca); đọc offline giữ nguyên `trust` như lúc phát, kèm thế hệ và tuổi thư viện (ca ON-C05 ở `silk-offline`) <!-- [2026-12-16 12:14 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-C12 --> | ĐẠT |
| C06 | đồng ý, quyền, cache | phép chiếu đi qua Library từ thế hệ 37: chỉ sợi `sharing: library` + đồng ý nội dung mới mang essence, còn lại NOT_SHARED (ca ON-C04, SC-P3…P5); bản sao đã ký trên đĩa khi website không trả lời (ON-C12) <!-- [2026-12-16 12:19 PM Johnny Chu - Chu Hoàng Anh] MAT-14 C06 --> | ĐẠT (đồng ý, quyền, bản sao đã ký); bộ nhớ đệm của website: chưa đo |
| C07 | đầu vào hỏng, chèn chỉ thị | ca ON-C07, ON-D0…D4; 6 vector URL độc chung Node + PHP (`javascript:`, http, máy chủ giả, `..`, không phải `.silk.md`, kèm truy vấn); payload vượt trần (essence, thẻ, số mục, khái niệm) loại cả tệp; đọc offline có trần 4 MiB / 16 MiB <!-- [2026-12-16 12:19 PM Johnny Chu - Chu Hoàng Anh] MAT-14 C07 --> | ĐẠT |
| C08 | CLI cũ, ghim, rollback | 50 lệnh test cũ đạt; rollback = ghim commit cũ; chạy thật qua bốn kit (fetch · verify · find · project · verify) 6/6 mỗi kit | ĐẠT <!-- [2026-12-15 04:32 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-03 --> |
| C09 | 7 loại | schema có enum 7 loại; adapter mới có `business-silk`; adapter `function`, `contract` (ON-08a + `schema/**` ở ON-08c), `evidence`, `failure-knowledge` (ON-08b); `framework`, `workflow` (ON-08d) — đủ 7 loại | ĐẠT |
| C10 | tra vi/en, không khớp, mơ hồ | bộ 32 câu có nhãn `schema/silk-library/silk-queries.vectors.json` (vi, vi không dấu, en; 25 khớp một, 3 mơ hồ, 4 không khớp), chấm bằng `silk.mjs eval-queries` và trong self-test trên thư viện thật (thế hệ 38, 13 sợi): khớp một 24/25, mơ hồ 3/3, không khớp 4/4. Trượt: "first expired first out picking" (sợi FEFO thiếu từ khoá tiếng Anh; không chỉnh bộ tra theo bộ câu). Nhãn do người chỉ đạo viết sau khi xem tên sợi nên có thiên lệch; bộ câu do người ngoài viết: chưa <!-- [2026-12-16 12:27 PM Johnny Chu - Chu Hoàng Anh] MAT-14 C10 --> | ĐẠT (ngưỡng 90% / 100% / 100%) |
| C11 | ca vàng open-ketoan | §5 | ĐẠT cho giá bán cố định; bốn ca còn lại chỉ có kiểm máy, chưa người chấm |
| C12 | offline, Library lỗi | phép chiếu chạy cục bộ không mạng; website không trả lời ⇒ `silk.mjs library <owner/repo:id>` đọc thư viện đã ký trên đĩa (sha256 theo manifest, chữ ký khi có khoá; tệp bị sửa ⇒ LIBRARY_MISMATCH; khoá lạ ⇒ UNTRUSTED). 8 ca, 4/4 đột biến bị bắt; chạy thật: open-kiot `retail.line-money` thế hệ 38 VERIFIED <!-- [2026-12-16 12:14 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-C12 --> | ĐẠT |
| C13 | REUSE / NO-OP không sinh tệp | phép chiếu không ghi tệp | ĐẠT |
| C14 | biên nhận dùng lại | `silk.mjs receipts` tính biên nhận `bizcity_silk_reuse_receipt@1` từ thư viện đã ký, không lập sổ: sợi B được phát kèm bất biến kế thừa từ sợi A (repo khác) và các quy tắc đó đúng là bất biến của A trong cùng thư viện ⇒ một biên nhận, mã = băm nội dung, ghim commit hai bên. `kpi --library` đếm `reused_by_other_repo` theo biên nhận (cận dưới; dùng lại chỉ tự khai vẫn ở `declared_reuse`). 6 ca, 3/3 đột biến bị bắt. Thế hệ 38: 1 biên nhận — open-kiot `retail.line-money` dùng open-ketoan `sales.pos-line-money` R01–R04 <!-- [2026-12-16 12:32 PM Johnny Chu - Chu Hoàng Anh] MAT-14 C14 --> | ĐẠT |
| C15 | kích thước, phụ thuộc | +2 tệp mã, 0 phụ thuộc mới | ĐẠT |

## 3. Phase

| Phase | Kết quả | Trạng thái | Việc còn / chặn |
|---|---|---|---|
| ON-00 | §1, ADR-0007 | **ĐẠT** | ADR chủ duyệt 2026-12-15 |
| ON-01 | chuẩn, schema, khối mô tả, hồ sơ 7 loại | **ĐẠT** | — |
| ON-02 | `silk-neuralese.mjs`, `project`, SILK-11, 24 ca mới (101 → 125) | **ĐẠT** | — |
| ON-03 | CLI trong `silk.mjs` | **ĐẠT** (PR #233 đã merge) | PR #233 (`b7c2501`): khối AGENTS + hai mẫu Starter có dòng `project` theo ngân sách, câu "dùng:" có `project`. Bốn kit dời ghim `5e8c599` → `b7c2501`: accounting #36, agent #35, crm #35, erp #36 (`npm test` 19/19 mỗi kit). Bản open-ketoan kit ghim (`v0.1.0`) chưa có sợi nào, nên lần chạy thử dùng sợi giá bán cố định chép vào `docs/silk` của app tạm |
| ON-04 | chạy thử 11 sợi, không sửa tệp nào | **ĐẠT** | chủ báo 15/12/2026 "nghiệp vụ ok": nghiệp vụ đã duyệt lần chạy thử 11 sợi (không có phiếu chấm theo người, chỉ có lời chủ) <!-- [2026-12-15 04:39 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-04 ON-05 -->; chưa thêm khối `neuralese:` vào sợi nào (sửa sợi open-ketoan là việc của nhóm nghiệp vụ, cần người duyệt `concepts`) |
| ON-05 | Library: JSON / Markdown theo ngân sách, `llms.txt` | **ĐẠT** | `publish` ghi `library/_silk/_neuralese-<repo>.json` (`open_neuralese_library@1`, 11 mục open-ketoan); vector chung `schema/open-neuralese/library.vectors.json`; tracking-open-library 0.16.0 thêm `GET /agent/silks` và `/agent/silks/<owner>/<repo>/<id>?level=&budget=` (T22 ĐẠT). PR #230, #32 đã merge. Markdown + `llms.txt`: tracking-open-library PR #33 (0.17.0, `format=md` cùng `select()`, mục Open Library qua filter; T23 ĐẠT, bắt hai đột biến) và open-hub PR #41 (2.14.3, filter `bizcity_open_hub_llms_sections`). Đã chạy trên bizcity.vn từ tracking-open-library 0.17.1 (`?format=md` và `/llms.txt` kiểm bằng curl); thế hệ hiện tại 38 <!-- [2026-12-16 12:00 PM Johnny Chu - Chu Hoàng Anh] MAT-14 --> |
| ON-06 | Agent Less Skill | PARTIAL | agentless-skill PR #4: mục "Business rules written as Silk Threads" trong `references/knowledge.md` (`silk.mjs project`, `/agent/silks`, câu Q mở thì hỏi chủ, mâu thuẫn thì báo, `BUDGET_TOO_SMALL` thì nâng ngân sách); `SKILL.md` không đổi, `evals/check.mjs` OK. PR #4, #5 đã merge; phát hành **v0.1.1** (`94f4d4b`). PR dời ghim `5c85518` → `94f4d4b`: clone-everything #20, excel-to-anything #24, html-to-anything #7, screenshot-to-anything #9, vibe-to-production #6 (`npm test` đạt cả năm); opensilk-growth #57 (`skillUrl`/`skillVersion`, `llms.txt`, test 84/84). Sáu PR đã merge. Kiểm lại 2026-12-16: khối pitch README open-silk và `data/open-silk-growth.php` của open-hub đều đã trỏ `v0.1.1` (đã sinh lại). <!-- [2026-12-16 11:58 AM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-06 --> Chưa có lượt chạy agent nào đo tác dụng |
| ON-07 | benchmark đối chứng B0–B3 | **BLOCKED** | ngân sách đo là nợ ([30 §6f](30-SILK-THREAD.md)); nhánh D chưa có trong harness |
| ON-08 | adapter 6 loại còn lại | **ĐẠT** (adapter; đưa vào thư viện ON-05 là việc sau) | **ON-08a** `function` + `contract` (symbol vai `CTR`): `projectSymbol` + `library-agent.mjs project`; 3488 symbol open-silk `0.8.0-beta.22` đều khớp schema ở ba mức (2166 function, 1322 contract; thẻ ~55, essence ~110 token ước lượng); đầu ra `silk.mjs project` của 11 sợi giữ nguyên từng byte sau khi tách phần giao. <!-- [2026-12-15 04:48 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-08a --> **ON-08b** `evidence` (`bizcity_verification_run@1`, kiểm bằng `checkRun`) + `failure-knowledge` (`bizcity_failure_map@1`, kiểm bằng schema của platform): `tools/lib/neuralese-assets.mjs` + CLI `tools/neuralese.mjs project <tệp>`; 11 ca tự kiểm, 4 đột biến đều bị bắt; lần ghi bằng chứng đầu ra FAIL 3 ca vì hàng bản đồ chưa có mã (`code: null`) lọt vào `keywords` — đã sửa, thêm ca ON-F5. Bằng chứng `ledger/neuralese/20261215T104041908Z-4b63acb40e8c5e3c.json`: 104/104 PASS (24 evidence + 2 fixture bản đồ lỗi × 3 mức + ngân sách). Chạy trên tệp thật: 24/24 phiếu `bizcity_verification_run@1` trong `ledger/` ra OK (7 tệp loại khác ⇒ `UNSUPPORTED`, đúng); open-ketoan `7f09376`: 12/30 bản đồ lỗi ra OK, 18 bị từ chối `INVALID` — cả 18 cũng bị `failure-check.mjs` báo `SC-FAIL-2` (giá trị `action` / mã câu hỏi / `target` ngoài schema), nên adapter không tự đặt luật riêng; `failure-check` còn bắt thêm 3 bản đồ qua schema mà sai sâu hơn ⇒ `trust.verification` của bản đồ lỗi luôn `null` (thư viện không chứng nhận). Sửa 18 bản đồ là việc của open-ketoan (lane nghiệp vụ), không làm ở đây — đã ghi nợ kỹ thuật hoanganh8389/open-ketoan#1865, giao Thuy2k. <!-- [2026-12-15 05:39 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-08b --> **ON-08c** `contract` từ JSON Schema: `projectJsonSchema` (một tệp `schema/**/*.schema.json` = một hợp đồng; mã = đường dẫn trong `$id` vì title không duy nhất — `spine/sync` và `sync/delivery` cùng ghi `bizcity_sync@1`; tên trên dây vào `aliases`; essence liệt kê trường bắt buộc `*` và từng `$defs`); `projectFile` nhận ra JSON Schema theo `$schema` / `$id`. 23/23 schema của platform ra OK sau khi bổ sung `$schema` + `title` cho `code-quality.schema.json` (trước đó INVALID: thiếu hai khoá); 15 ca tự kiểm, 3 đột biến mới đều bị bắt. Bằng chứng `ledger/neuralese/20261215T105138700Z-c9208d1fd26b66a0.json`: 200/200 PASS (25 evidence + 2 bản đồ lỗi + 23 hợp đồng schema; 3 mức + ngân sách). Còn: `framework`, `workflow` — chưa repo nào có tệp máy đọc cho hai loại này (không có tệp `bizcity_order_flow@1` / `bizcity_item_lifecycle@1` nào ngoài schema), và `## Luồng` của sợi đã nằm trong phần chiếu `business-silk`; tách ra là bản sao ⇒ chờ Q-ON-5 <!-- [2026-12-15 05:51 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-08c --> **ON-08d** (chủ duyệt Q-ON-5): `workflow` = khung nhìn mục `## Luồng` của sợi (`projectWorkflow`, `neuralese.mjs project <sợi> --as workflow`; mã `<sợi>#luong`; giữ nguyên văn mục, tách bước + chuyển `a → b`, kèm đúng quy tắc được dẫn; context = tệp sợi). Mục Luồng KHÔNG có trong essence của `business-silk` (biểu thức `ESSENCE`), nên đây là phần bổ sung, không phải bản sao. open-ketoan: 3/11 sợi có Luồng (`inventory.fefo-picking` 5 bước, `inventory.stock-transfer`, `inventory.transfer-request`) đều ra OK; sợi không có Luồng ⇒ `INVALID` có lý do. `framework` = một bản phát hành được ghim: `release-manifest.json` (`bizcity_release_manifest@1`, open-silk) ⇒ `projectReleaseManifest` (mã `open-silk@<bản>`, ghim commit nguồn, từng gói + sha256 + phụ thuộc, cách ghim bằng URL tệp, migration, API surface; chỉ kiểm hình dạng trường được đọc — chuẩn đầy đủ là `tools/ban-phat-hanh.mjs` của open-silk, lane R; `trust.verification` = null; URL phát hành ở `relations.release` vì `canonical_url` chỉ nhận blob ghim commit). 19/19 bản phát hành có manifest (v0.8.0-beta.8 … v0.9.0) ra OK. Tự kiểm thêm 4 ca workflow (ON-W1…W4) + 3 ca framework (ON-R1…R3); 6 đột biến đều bị bắt. Bằng chứng `ledger/neuralese/20261215T110245650Z-c05f8e8ebaccecb0.json`: 220/220 PASS (26 evidence + 2 bản đồ lỗi + 23 hợp đồng + 1 framework + 3 workflow open-ketoan `278e1d6`; 3 mức + ngân sách). Còn: đưa 5 loại mới vào tệp thư viện `library/_silk/_neuralese-<repo>.json` + REST của tracking-open-library (hiện chỉ giao `business-silk`) <!-- [2026-12-15 06:01 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-08d --> |
| ON-09 | đưa loại mới vào thư viện + REST | **ĐẠT cho `workflow`**; 4 loại còn lại vào thư viện ở ON-10 (framework) và ON-11 (contract, evidence; failure-knowledge có REST nhưng chưa có dữ liệu) <!-- [2026-12-16 12:00 PM Johnny Chu - Chu Hoàng Anh] MAT-14 --> | **Bước 1 (platform):** `open_neuralese_library@2` = `@1` + khoá `workflow` trên mỗi mục (`{ref <sợi>#luong, card, essence, tokens, rule_ids}` hoặc `null`; cùng phạm vi đồng ý — thẻ-only không mang chữ, không mang mã quy tắc; mã quy tắc phải có trong sợi). `checkLibrary` nhận `@1` và `@2`; `workflowView()` cho `selectLevel` dùng lại; vector chung PHP `base2` / `cases2` (10 ca) / `select2` (6 ca); self-test ON-L1…L3, 3 đột biến đều bị bắt. Dữ liệu thật open-ketoan: `@2` 11 sợi hợp lệ, ngoài khoá `workflow` giống hệt `@1` từng byte, 3 sợi có workflow. `publishIndex` vẫn GHI `@1` (bộ đọc PHP 0.17.1 bỏ cả tệp khi gặp schema lạ). **Bước 2:** tracking-open-library 0.18.0 (#36) đọc `@2` + `agent/silks/…?view=workflow` — chủ cài 15/12, trước khi có dữ liệu `view=workflow` trả 404 `tol_no_workflow`. **Bước 3** (#244): mặc định `@2`, dựng lại từ open-ketoan `39a8641` (11 sợi, chỉ commit ghim đổi), manifest thế hệ 31 đã ký (VERIFIED); chủ chạy `wp tol sync`. **Trên bizcity.vn 15/12 tối:** `inventory.fefo-picking` / `stock-transfer` / `transfer-request` `?view=workflow` ⇒ 200 (FEFO: 5 bước + R01, R02); `catalog.item-identity`, `pricing.fixed-selling-price` ⇒ 404 còn route sợi 200; `budget=50` ⇒ `BUDGET_TOO_SMALL` tối thiểu 239, không lộ bước; tra `q=FEFO` ⇒ `workflow: true`; `llms.txt` đánh dấu "· có luồng". Phát hiện khi kiểm: đầu Markdown ghi `@1` dù tệp `@2` ⇒ sửa ở 0.18.1 (tracking-open-library #38, T25), chờ chủ cài. <!-- [2026-12-15 07:51 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-09 --> `framework`, `contract` (schema), `evidence`, `failure-knowledge` chưa có chỉ mục: nguồn của chúng không phải sợi của repo nguồn, cần chỗ công bố riêng <!-- [2026-12-15 07:05 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-09 --> |
| ON-10 | `framework` vào thư viện + REST | **ĐẠT** (framework) | **Bước 1 (platform):** `open_neuralese_frameworks@1` ở `library/_neuralese/frameworks-<repo>.json` — mỗi bản phát hành ỔN ĐỊNH của open-silk (không prerelease, có `release-manifest.json`) một mục `{ref, id open-silk@<bản>, version, url trang phát hành, fetch_url tệp manifest, source_commit, source_digest, trust {declared_by, verification: null}, tokens, card, essence}`; context trỏ tệp phát hành (`selectLevel` nhận `fetch_url` tuỳ chọn, sợi giữ cách cũ). `neuralese-releases.mjs publish` lấy manifest bằng `gh`, dựng, kiểm (`checkFrameworks`), ghi tất định (chạy hai lần giống từng byte). Dữ liệu thật: 4 bản (0.9.0, 0.8.2, 0.8.1, 0.8.0, mỗi bản essence ~600 token); 14 bản cũ hơn không có `release-manifest.json` ⇒ bỏ qua và báo, không bịa. Vector chung PHP `frameworks.vectors.json` (13 ca kiểm + 5 ca chọn mức); self-test ON-K1…K4; 4 đột biến đều bị bắt. Thư viện KHÔNG tải .tgz, không kiểm sha256 gói — việc của `ban-phat-hanh.mjs` (open-silk, lane R). **Bước 2 (tracking-open-library 0.19.1, live 2026-12-15):** `agent/frameworks` liệt kê 4 bản; `…/open-silk/open-silk@0.9.0?level=essence&format=md` trả 200 (~600 token, đầu `open_neuralese_frameworks@1`); `budget=20` ⇒ `BUDGET_TOO_SMALL` (tối thiểu 600), không cắt; `@9.9.9` ⇒ 404; `?level=context` trỏ `release-manifest.json`; `llms.txt` có 4 dòng khung. Lỗi đã gặp: 0.19.0 trả 404 cho tuyến từng khung vì `@` trong id phá regex route của WordPress (`@^…$@i`); sửa 0.19.1, T26 nay khớp route bằng bộ khớp thật. Còn mở: `contract` từ schema, `evidence`, `failure-knowledge` chưa có chỉ mục thư viện (nguồn không phải silk, cần quyết nơi xuất bản). <!-- [2026-12-15 08:01 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-10 --> |
| ON-11 | `contract` (rồi `evidence`, `failure-knowledge`) vào thư viện + REST — Q-ON-6 | **PARTIAL** | **Bước 1 (platform, chủ duyệt Q-ON-6 ngày 15/12):** `neuralese-publish.mjs contracts` ghi `library/_neuralese/contracts-<repo>.json` (`open_neuralese_contracts@1`, mục = một schema ở commit ghim, id = đường dẫn trong `$id`, `trust.verification` null, context trỏ blob ghim). Dữ liệu thật: platform 23, open-silk 1; ghi tất định (chạy hai lần giống từng byte). Vector chung PHP `contracts.vectors.json` (15 ca kiểm + 5 ca chọn mức); self-test ON-C5…C9 (C9 nay kiểm cả tệp thư viện thật đã commit); 5/5 đột biến bị bắt. **Bước 2:** tracking-open-library 0.20.0 đọc tệp + `agent/contracts`. **Sau đó:** `evidence` (N = 5 phiếu gần nhất cho mỗi kind + scope) rồi `failure-knowledge`; open-ketoan chỉ vào sau khi nhóm kế toán đồng ý. <!-- [2026-12-15 09:19 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-11 --> **Contract chạy trên bizcity.vn** (15/12 tối, TOL 0.20.0 + thế hệ 34, chủ cài và đồng bộ): `agent/contracts` 24 mục, từng hợp đồng 200 (JSON, `format=md`), essence thiếu ngân sách ⇒ `BUDGET_TOO_SMALL` tối thiểu 153, mã lạ 404 `tol_unknown_contract`, `llms.txt` có mục hợp đồng. **Evidence + failure (platform):** `neuralese-publish.mjs evidence **Evidence + failure LIVE (2026-12-16 09:08 AM):** chủ cài tracking-open-library 0.21.0 (zip 57d991c8) + `wp tol sync` ⇒ thế hệ 37 VERIFIED. Đo bằng curl ngày 16/12: `agent/evidence` 200, 25 mục, OK; một mục `?format=md` 200 text/markdown; mã không có ⇒ 404 `tol_unknown_evidence`; `agent/failure-maps` 200 NOT_FOUND, 0 mục (đúng: platform không có bản đồ lỗi thật); mục không có ⇒ 404 `tol_unknown_failure_map`; `agent/contracts` 200, 24 mục; `llms.txt` có mục evidence. Còn lại: failure-knowledge và contract của open-ketoan chờ tổ kế toán đồng ý + open-ketoan#1865 (bản đồ lỗi `Q-NSU10-04` và `roadmap.schema.json` `$id` chưa qua kiểm). <!-- [2026-12-16 09:08 AM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-11 --> |
| ON-RD | latent adapter | không mở | ngoài MVP |

## 4. Chỉ số (KR đề xuất, chưa vào danh mục Scoreboard)

Danh mục `docs/standard/metrics/opensilk-agent-adoption.json` giữ mục tiêu do chủ đặt; các dòng dưới **chưa** được thêm vào đó.

| KR | Định nghĩa | Hiện có |
|---|---|---|
| ON-KR1 Giữ cốt lõi | quy tắc, câu mở, mâu thuẫn có trong L1 / có trong tệp | 64 / 64 quy tắc, 0 mất (cổng cứng) |
| ON-KR2 Token L1 / L2 | ước lượng, 11 sợi | 5 775 / 11 827 (giảm 51,2 %) |
| ON-KR3 L1 Neuralese so với `show` | ước lượng | 5 775 / 6 040 (giảm 4,4 %) |
| ON-KR4 Recall@5, Success@3 Silk | bộ câu có nhãn | UNKNOWN (chưa có bộ câu) |
| ON-KR5 Đúng việc, chi phí mỗi việc đúng | benchmark agent | UNKNOWN (ON-07 bị chặn) |

## 5. Bằng chứng

| run_id | Loại | Commit | Kết quả |
|---|---|---|---|
| [`20261215T081820474Z-dc6cf65f234ab518`](../../../ledger/neuralese/20261215T081820474Z-dc6cf65f234ab518.json) | test: 50 lệnh của `npm test`, chạy từng lệnh | `0f6190a` | PASS 50 / 50; self-test Silk 125 ca |
| [`20261215T081917092Z-592c70133f179fa1`](../../../ledger/neuralese/20261215T081917092Z-592c70133f179fa1.json) | benchmark tĩnh, open-ketoan `ccaeb69` | `0f6190a` | PASS 11 / 11 ([bảng](../../../ledger/neuralese/bench/open-ketoan-ccaeb6910edf.json)) |
| [`20261215T092946045Z-8ec80fe9da3a8c55`](../../../ledger/neuralese/20261215T092946045Z-8ec80fe9da3a8c55.json) | test: kit accounting đầu-cuối (fetch, verify, find, project ngân sách 50 ⇒ mã 3 `BUDGET_TOO_SMALL`, project essence, verify) | `b7c2501` | PASS 6 / 6 |
| [`20261215T093005531Z-39873d5e2c652987`](../../../ledger/neuralese/20261215T093005531Z-39873d5e2c652987.json) | test: kit agent đầu-cuối (fetch, verify, find, project ngân sách 50 ⇒ mã 3 `BUDGET_TOO_SMALL`, project essence, verify) | `b7c2501` | PASS 6 / 6 |
| [`20261215T093015400Z-a7cee7eb62ac8377`](../../../ledger/neuralese/20261215T093015400Z-a7cee7eb62ac8377.json) | test: kit crm đầu-cuối (fetch, verify, find, project ngân sách 50 ⇒ mã 3 `BUDGET_TOO_SMALL`, project essence, verify) | `b7c2501` | PASS 6 / 6 |
| [`20261215T093036187Z-834f65cf9f4123e0`](../../../ledger/neuralese/20261215T093036187Z-834f65cf9f4123e0.json) | test: kit erp đầu-cuối (fetch, verify, find, project ngân sách 50 ⇒ mã 3 `BUDGET_TOO_SMALL`, project essence, verify) | `b7c2501` | PASS 6 / 6 |
| [`20261215T095340167Z-a8d13eba67b5cb13`](../../../ledger/neuralese/20261215T095340167Z-a8d13eba67b5cb13.json) | test: `projectSymbol` trên 3488 symbol open-silk `0.8.0-beta.22` (3 mức khớp schema + thiếu ngân sách không lộ chữ ký) | `e2ca144` | PASS 13952 / 13952; 1 symbol `partial` (mô tả withheld) |
| [`20261215T140314954Z-bbc909c988c8e8ab`](../../../ledger/neuralese/20261215T140314954Z-bbc909c988c8e8ab.json) | checker: tệp thư viện — `_neuralese-open-ketoan.json` (@2; 3 sợi có workflow, thiếu ngân sách ⇒ `BUDGET_TOO_SMALL`) và `frameworks-open-silk.json` (4 bản ổn định, `trust.verification` null, context trỏ `release-manifest.json`); sha256 hai tệp khớp `library/manifest.json` thế hệ 32 | `3cc7206` | PASS 58 / 58 |
| [`20261215T140314959Z-a76441c8f82475cb`](../../../ledger/neuralese/20261215T140314959Z-a76441c8f82475cb.json) | smoke: site thật `bizcity.vn` (chỉ GET, chạy từ máy local) — luồng 3 sợi 200, `tol_no_workflow` 404 cho 2 sợi không có luồng và sợi vẫn 200, `BUDGET_TOO_SMALL`, đầu Markdown @2, danh sách + từng khung framework, 404 bản không có, `llms.txt` | `3cc7206` | PASS 16 / 16 |

**Ca vàng giá bán cố định** (`pricing.fixed-selling-price`): L1 giữ R01–R10, Q1–Q8 vẫn mở (`decided` rỗng), bốn mâu thuẫn (giá gồm thuế hay chưa với R02; hai công thức; R06 giữ giá cũ khác TU-DONG; một hay hai bảng tự động), trạng thái `proposed` · `spec-only` · `none` · `not-recorded` chép nguyên. Phép chiếu không chọn giải pháp cho câu nào.

**Đột biến:** bỏ kiểm ngân sách ⇒ ca ON-C04 hỏng; làm rơi một quy tắc ⇒ ON-C03, ON-C07 hỏng.

**Đọc đúng số:** mức giảm 51 % so với cả tệp `show essence` đã đạt sẵn (49 %); Neuralese thêm khoảng 4 %. Đây là số token ước lượng trên tệp, không phải token của một phiên agent, và không nói gì về đúng / sai hay chi phí của việc.

## 6. Câu hỏi cho chủ

Chủ trả lời 2026-12-15: "duyệt, merge và tiếp" ⇒ Q-ON-1 duyệt; Q-ON-2…4 theo cột đề xuất. <!-- [2026-12-15 03:25 PM Johnny Chu - Chu Hoàng Anh] MAT-14 — chủ duyệt 2026-12-15 -->

| Mã | Câu | Đề xuất |
|---|---|---|
| Q-ON-1 | Duyệt ADR-0007 (một bản ở bizcity-platform, chuyển sang open-silk khi có đường ghim package)? | duyệt |
| Q-ON-2 | Chi ngân sách cho ON-07 (B0–B3, ≥ 5 lượt đạt mỗi nhánh)? | chưa, chờ ON-05 xong để nhánh B3 có Library thật |
| Q-ON-3 | Ai duyệt `concepts` khi thêm khối `neuralese:` vào sợi open-ketoan? | nhóm nghiệp vụ open-ketoan, mỗi sợi một PR |
| Q-ON-4 | Đưa ON-KR1…5 vào danh mục Scoreboard? | sau lượt đo đầu của ON-07 |
| Q-ON-5 | Nguồn của `workflow` và `framework` (ON-08)? Đề xuất: `workflow` = khung nhìn trỏ vào mục `## Luồng` của sợi (`<sợi>#luong`, không tạo tệp mới); `framework` = `package.json` + CANON của gói lõi, chỉ làm khi có gói phát hành được ghim | **duyệt** 15/12/2026 — làm ở ON-08d <!-- [2026-12-15 05:51 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-08c --> <!-- [2026-12-15 06:01 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-08d --> |
| Q-ON-6 | Nơi xuất bản ba loại còn lại (`contract`, `evidence`, `failure-knowledge`)? | **§6b**: mỗi loại một tệp `library/_neuralese/<loại>-<repo>.json` do platform xuất bản và ký, như `framework`; làm theo thứ tự contract → evidence → failure-knowledge. **Chủ duyệt 15/12/2026 ("đồng ý")** — một tệp một loại; N = 5; open-ketoan chờ nhóm kế toán (không chặn việc khác) |

## 6b. Đề xuất Q-ON-6 — nơi xuất bản `contract`, `evidence`, `failure-knowledge`
<!-- [2026-12-15 09:06 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-10 — đề xuất theo hệ sinh thái repo hiện có; chờ chủ duyệt -->

**Số liệu nguồn (đọc `origin/main` ngày 15/12/2026):**

| Repo | Schema JSON (`*.schema.json`) | Bản đồ lỗi (`*.failure-map.json`) | Phiếu kiểm chứng (`ledger/*.json`) | Ghi chú |
|---|---|---|---|---|
| bizcity-platform | 23 | 3 (fixture) | 37 | của chủ, không có dữ liệu kế toán |
| open-ketoan | 13 (`docs/contracts/`) | 30 — **18 sai schema** (open-ketoan#1865, Thuy2k) ⇒ 12 dùng được | 0 | dữ liệu nghiệp vụ của nhóm kế toán |
| open-silk | 1 | 0 | 0 | |
| open-cake · open-kiot | 0 | 0 | 0 | chưa có nguồn |

**Quy ước đang chạy (dùng lại, không đổi):** thư viện công khai duy nhất là `library/` của platform, có chữ ký; mỗi nguồn một tệp theo tên (`_silk/…`, `_neuralese/frameworks-<repo>.json`); nguồn chỉ vào khi đồng ý rõ (`sharing: library`, hoặc `grant` ở `.bizcity/open-agent.json`); plugin cũ bỏ cả tệp có schema lạ nên thêm tệp mới không làm vỡ ai; `manifest.json` đã có chỗ `evidence_refs[]`.

**Đề xuất — một tệp một loại, không gộp chung** (gộp thì một lỗi hỏng cả ba, và plugin cũ bỏ trọn tệp):

| Loại | Tệp | Schema tệp | Nguồn | Id | Vào thư viện khi |
|---|---|---|---|---|---|
| `contract` | `library/_neuralese/contracts-<repo>.json` | `open_neuralese_contracts@1` | mọi `**/*.schema.json` hợp lệ ở commit ghim (`projectJsonSchema`) | đường dẫn trong `$id` | **platform + open-silk ngay** (repo của chủ); open-ketoan sau khi nhóm kế toán đồng ý (`grant`) |
| `evidence` | `library/_neuralese/evidence-<repo>.json` | `open_neuralese_evidence@1` | phiếu `bizcity_verification_run@1` đã qua `verification-run-check`, **không** chép lại phiếu | `run_id` | platform ngay; repo khác khi có `ledger/`. Chỉ thẻ + tóm tắt (trạng thái, số ca, phạm vi, commit); mức context trỏ tệp phiếu ở commit ghim (`fetch_url`, như framework). Giữ **N phiếu gần nhất cho mỗi (kind, scope)** — đề xuất N = 5 — để tệp không phình |
| `failure-knowledge` | `library/_neuralese/failure-<repo>.json` | `open_neuralese_failure@1` | chỉ bản đồ **qua `failure-map-check`**; bản sai khuôn bị bỏ và báo (như 14 bản phát hành thiếu manifest) | đường dẫn tệp màn | platform (3 fixture) ngay; open-ketoan khi nhóm kế toán đồng ý **và** open-ketoan#1865 xong (hiện chỉ 12/30 dùng được) |

**Giữ nguyên các luật đã đặt:** `trust.declared_by = source-repo`, `trust.verification = null` (thư viện không chứng nhận); thiếu ngân sách ⇒ `BUDGET_TOO_SMALL`, không cắt; `evidence` chỉ chứa chuỗi qua R-VR-9 (không bí mật, không đường dẫn máy); một mục sai ⇒ bỏ cả tệp (cùng luật `frameworks`).

**Công cụ và plugin (mỗi bước ≤ 4 việc):** (1) `tools/neuralese-publish.mjs <contracts|evidence|failure> --repo` — dựng từ `neuralese-releases.mjs`, kèm vector chung PHP/Node cho từng schema tệp; (2) ký lại `library/manifest.json` bằng `library-activity.mjs publish-library --write`; (3) tracking-open-library 0.20.0: `agent/contracts`, `agent/evidence`, `agent/failure-maps` và tuyến `{owner}/{repo}/{id}`, cùng `llms.txt`; **tuyến có `@`/`.` trong id phải thoát đúng và có test chạy qua bộ khớp WordPress** (bài học 0.19.0); (4) kiểm trên site thật, ghi phiếu bằng chứng. Thứ tự: `contract` → `evidence` → `failure-knowledge` (hai việc đầu không phụ thuộc ai).

**Đã cân nhắc và bỏ:** (a) một tệp `assets-<repo>.json` chung — vỡ cả ba khi một loại lỗi; (b) mỗi repo nguồn tự xuất bản — CI đang bị khoá billing và nhiều nơi ký thì khó giữ một khoá; (c) đưa nguyên phiếu kiểm chứng vào thư viện — phiếu là bất biến (R-VR-5) và có thể dài, chỉ cần con trỏ + tóm tắt.

**Cần chủ quyết:** (1) đồng ý hướng một tệp một loại; (2) N = 5 phiếu cho mỗi (kind, scope); (3) open-ketoan vào `contract` / `failure-knowledge` chỉ sau khi nhóm kế toán đồng ý — chủ hay Thuy2k hỏi nhóm?

## 7. Nhật ký

- **15/12/2026:** ON-00 kiểm kê; ON-01, ON-02 lên nhánh `feat/on-00-neuralese`; ON-04 chạy thử 11 sợi; hai phiếu bằng chứng.
- **15/12/2026 chiều:** chủ duyệt ADR-0007, merge PR #229; ON-05 mã + test (platform self-test 128 ca, `npm test` 50/50; plugin 20 ĐẠT kể cả T22, T6/T13 hỏng do PHP local thiếu ext-sodium, có từ trước); manifest thế hệ 30 ký lại. <!-- [2026-12-15 03:35 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-05 -->
- **15/12/2026 chiều:** ON-06 mở agentless-skill PR #4; lệnh `project` chạy thử trên open-ketoan main (giá bán cố định: ngân sách 50 ⇒ BUDGET_TOO_SMALL, essence ≈ 1288 token ước lượng, Q1–Q8 mở). <!-- [2026-12-15 03:45 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-06 -->
- **15/12/2026 chiều:** AgentLess v0.1.1 phát hành; mở sáu PR dời ghim. <!-- [2026-12-15 04:17 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-06 -->
- **15/12/2026 chiều:** ON-03 — PR #233 merge (`b7c2501`); bốn kit dời ghim, bốn phiếu bằng chứng chạy thật qua kit. <!-- [2026-12-15 04:32 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-03 -->
- **15/12/2026 chiều:** ON-04 ĐẠT theo lời chủ "nghiệp vụ ok"; ON-05 mở tracking-open-library #33 và open-hub #41 (Markdown + llms.txt). <!-- [2026-12-15 04:39 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-04 ON-05 -->
- **15/12/2026 chiều:** ON-05 chạy đúng trên bizcity.vn sau 0.17.1 (0.17.0 trả 500 ở `format=md`, sửa ở tracking-open-library #34); ON-08a `function` + `contract`. <!-- [2026-12-15 04:48 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-08a --> ON-08b `evidence` + `failure-knowledge`; 18/30 bản đồ lỗi open-ketoan chưa đúng schema (open-ketoan#1865, giao Thuy2k). ON-08c `contract` từ `schema/**` (23/23); ON-08d `workflow` + `framework` (Q-ON-5 duyệt) — đủ 7 loại adapter. <!-- [2026-12-15 06:01 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-08d --> <!-- [2026-12-15 05:51 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-08c --> <!-- [2026-12-15 05:39 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-08b -->
- **15/12/2026 tối:** ghi phiếu bằng chứng ON-09/ON-10 (tệp thư viện PASS 58/58; site thật PASS 16/16; lần chạy đầu của phiếu site thật hỏng 3 ca vì script đọc `status` sai chỗ — nó nằm ở `data.delivery.status` — đã sửa script và chạy lại, site không sai); đề xuất Q-ON-6 (§6b). <!-- [2026-12-15 09:06 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-10 -->
