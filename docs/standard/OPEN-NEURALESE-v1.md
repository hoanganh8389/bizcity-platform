# `open_neuralese@1` — Open Neuralese: biểu diễn tri thức có cấu trúc cho agent

<!-- [2026-12-15 03:14 PM Johnny Chu - Chu Hoàng Anh] ON-01 — chuẩn nháp theo đề bài "Open Neuralese — Native Silk Integration" của chủ (15/12/2026). -->

> **Phiên bản:** 0.1.1-draft · 2026-12-15 · **Trạng thái:** **Nháp**, tuỳ chọn, mức nhắc. Không repo nào phải đổi gì.
> **Đứng dưới:** [Silk Thread Canon](../canon/SILK-THREAD-CANON.md) · [`bizcity_silk_thread@1`](BIZCITY-SILK-THREAD-v1.md). Không nới hai tài liệu đó.
> **Mã:** [`tools/lib/silk-neuralese.mjs`](../../tools/lib/silk-neuralese.mjs) · schema [`schema/open-neuralese/`](../../schema/open-neuralese/open-neuralese.schema.json) · đo [`tools/neuralese-bench.mjs`](../../tools/neuralese-bench.mjs).
> **Kiểm:** `node tools/silk.mjs --self-test` (ca ON-C*) · `node tools/silk.mjs check --repo <repo>` (SILK-11).
> **Kế hoạch, bằng chứng, việc chặn:** [PHASE-007 · 34](../phases/PHASE-007-ECOSYSTEM-MATURITY/34-OPEN-NEURALESE.md). Nơi đặt mã: [ADR-0007](../adr/ADR-0007-open-neuralese-o-platform.md).

## 0. Một câu

**Một phép chiếu tất định, có version, từ tài sản gốc (trước hết là tệp `.silk.md`) sang JSON có cấu trúc, để agent biết tài sản là gì, tin được tới đâu, và cần bao nhiêu token để đọc đủ phần không được bỏ.**

Open Neuralese v1 **không** phải latent communication, KV-cache, embedding hay một chuẩn quốc tế. Embedding (nếu có) chỉ là chỉ mục dẫn xuất. Chưa có số nào chứng minh tiết kiệm token, chi phí hay độ đúng (§7).

## 0b. Vị trí trong OpenSilk <!-- [2026-12-15 05:43 PM Johnny Chu - Chu Hoàng Anh] MAT-15 ON-POS — vị trí trong OpenSilk; sổ cái chuẩn và chỉ mục dẫn xuất cho bảy loại -->

Chủ chốt 2026-12-15: OpenSilk định vị là **framework Neuralese mã nguồn mở cho phần mềm doanh nghiệp liên thông kế toán do AI xây dựng**, và Open Neuralese là chuẩn ngữ nghĩa mở giúp agent **tìm, hiểu, dùng lại, kiểm chứng và phát triển** tri thức, năng lực nghiệp vụ. Câu chữ marketing (định nghĩa, câu giới thiệu, điều không được nói, trạng thái công bố) chỉ có một nguồn: opensilk-growth `brand/messaging.json › openNeuralese` và `docs/POSITIONING.md`. Tài liệu này giữ phần kỹ thuật; hai bên không chép câu của nhau.

Câu định vị là **đích hướng tới**. Chuẩn này vẫn là **bản nháp**, tuỳ chọn, mức nhắc; trạng thái từng loại tài sản ở §3 và §3b là nguồn duy nhất cho cột "trạng thái" mà growth công bố.

| Tên | Vai |
|---|---|
| OpenSilk | framework; dự án công bố Open Neuralese |
| Open Neuralese | chuẩn này: phép chiếu có cấu trúc, trạng thái tin cậy, ngân sách |
| Business Silk | loại tài sản đầu tiên (`business-silk`) |
| Open BA (tên cũ Open Library) <!-- [2026-12-22 01:45 PM Johnny Chu - Chu Hoàng Anh] OPEN-BA — chủ 2026-12-22: Open Library đổi tên hiển thị thành Open BA (Open Business Analysis), repo hoanganh8389/open-ba; tên cũ là tên gọi khác, đường dẫn / định danh / khuôn / API giữ nguyên --> | Thư viện BA mã nguồn mở: đánh chỉ mục và phục vụ tài sản (repo [open-ba](https://github.com/hoanganh8389/open-ba): bản đồ nghiệp vụ, tra theo ý định, scoreboard; dữ liệu có ký ở `library/` — đang ở repo này, dời sang open-ba theo đợt, xem ADR riêng; trang và API ở tracking-open-library) |
| AgentLess Skill | skill độc lập chọn đường; trong dự án OpenSilk nó đưa agent tới thư viện trước khi viết |

## 1. Ba lớp, một nguồn

| Lớp | Ở đâu | Ai sửa |
|---|---|---|
| Gốc | frontmatter v1 + thân Markdown + nguồn được ghim | người nghiệp vụ, agent theo vòng đời Silk |
| Khối mô tả `neuralese:` (tuỳ chọn) | trong chính tệp `.silk.md` | agent đề xuất, người duyệt |
| Phép chiếu | sinh khi đọc (`silk.mjs project`), không lưu vào repo | không ai sửa tay |

Không có tệp `.neuralese.md` / `.neuralese.json` riêng. Không có trường nào chép lại thứ đã có ở frontmatter v1.

## 2. Khối mô tả trong `.silk.md`

```yaml
# các trường bizcity_silk_thread@1 giữ nguyên
neuralese:
  schema: open_neuralese@1
  concepts: [selling-price, markup-on-cost, rounding, price-list]
  aliases: [giá niêm yết theo lãi]
```

| Khoá | Bắt buộc | Luật |
|---|---|---|
| `schema` | có | đúng `open_neuralese@1` (ON-D1) |
| `asset_type` | không | trong `.silk.md` phải khớp `kind` của sợi: `business-silk` (mặc định) hoặc `trust-silk` (ON-D2). Không ghi thì phép chiếu suy từ `kind` <!-- [2026-12-16 10:56 PM Johnny Chu - Chu Hoàng Anh] ONE-SILK lát A --> |
| `concepts` | không | danh sách `a-z0-9-`, ≤ 40 ký tự, ≤ 24 mục, không trùng (ON-D4) |
| `aliases` | không | chữ thuần ≤ 60 ký tự, ≤ 24 mục, không URL / backtick / `<>` (ON-D4) |
| khoá khác | — | cấm, nhất là khoá trùng v1 (`intent`, `keywords`, `version`, `commit`, `sharing`, `runs`…) (ON-D3) |

**Tương thích:** parser v1 đọc khoá `neuralese` thành chuỗi rỗng và bỏ qua các dòng lồng (ca ON-C01), nên sợi có khối vẫn qua mọi lệnh cũ. Sợi không có khối vẫn chiếu được; khi đó `concepts_source: none`. `check` chỉ kiểm khối khi khối có mặt (SILK-11). Không bump `bizcity_silk_thread@1`.

`rule_refs` / `decision_refs` **không** ghi vào khối: phép chiếu tự đọc từ bảng quy tắc và mục `Chưa quyết` / `Quyết định`.

## 3. Bảy loại tài sản

| `asset_type` | Nguồn gốc | Phép chiếu v1 |
|---|---|---|
| `business-silk` | `docs/silk/<id>.silk.md` | **có** (`projectSilk`) |
| ↳ `trust-silk` | cùng nguồn `docs/silk/<id>.silk.md`, `kind: trust` | **có** (`projectSilk`, cùng phép chiếu). Hồ sơ con của họ Silk, **không** phải loại thứ tám: bảy loại giữ nguyên. Bên đọc dùng schema trước bản này báo không hợp lệ, không coi là `business-silk` <!-- [2026-12-16 10:56 PM Johnny Chu - Chu Hoàng Anh] ONE-SILK lát A --> |
| `function` | symbol trong `library/<lib>/<ver>.json` (`symbol-inventory`) + view agent `library/_agent/` | **có** (`projectSymbol`, `library-agent.mjs project <id> --release`) <!-- [2026-12-15 04:48 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-08a --> |
| `framework` | bản phát hành được ghim: `release-manifest.json` (`bizcity_release_manifest@1`) | có — `neuralese.mjs project release-manifest.json`; mã `<repo>@<bản>` <!-- [2026-12-15 06:01 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-08d --> |
| `contract` | symbol vai `CTR`, `schema/**` | **có** cho symbol vai `CTR` (cùng `projectSymbol`) và cho `schema/**` (`neuralese.mjs project <tệp schema>`; mã = đường dẫn trong `$id`, tên trên dây là alias) <!-- [2026-12-15 05:51 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-08c --> |
| `workflow` | mục `## Luồng` của sợi — khung nhìn, không có tệp riêng | có — `neuralese.mjs project <sợi> --as workflow`; mã `<sợi>#luong` <!-- [2026-12-15 06:01 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-08d --> |
| `evidence` | `bizcity_verification_run@1`, `library/_impact/evidence/` | có — `tools/neuralese.mjs project <tệp>`; status là lời khai của repo nguồn <!-- [2026-12-15 05:39 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-08b --> |
| `failure-knowledge` | Failure Ledger, `bizcity_failure_map@1` | có — cùng CLI; chỉ kiểm schema, `trust.verification` = null, kiểm sâu bằng `failure-check.mjs` <!-- [2026-12-15 05:39 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-08b --> |

Không ép sáu loại kia thành `.silk.md`. Nhiều sợi có thể dẫn tới cùng một function / evidence; không tạo bản sao. Khoá xuyên repo: `owner/repo:id` + version + commit.

## 3b. Sổ cái chuẩn và chỉ mục dẫn xuất <!-- [2026-12-15 05:43 PM Johnny Chu - Chu Hoàng Anh] MAT-15 ON-POS — vị trí trong OpenSilk; sổ cái chuẩn và chỉ mục dẫn xuất cho bảy loại -->

Agent tìm tài sản qua **một** sổ cái chuẩn và các chỉ mục dẫn xuất từ nó. Không chỉ mục nào giữ tri thức có thẩm quyền: mỗi dòng mang `ref` (`owner/repo:id` hoặc id symbol) + phiên bản + commit trỏ về nguồn, và dựng lại được từ nguồn.

| Lớp | Ở đâu | Vai |
|---|---|---|
| Nguồn có thẩm quyền | repo chủ: `docs/silk/*.silk.md`, mã đã phát hành, `schema/**`, Failure Ledger, phiếu `bizcity_verification_run@1` | người và agent sửa theo vòng đời của từng loại |
| Sổ cái chuẩn | `library/manifest.json` (`bizcity_library_manifest@1`, có `generation`, digest từng tệp, chữ ký) | liệt kê mọi chỉ mục đã công bố; tệp không có trong manifest thì không được tin |
| Chỉ mục dẫn xuất | các tệp `library/**` bên dưới | sinh bằng công cụ, không sửa tay, không chép nội dung ngoài phạm vi đồng ý |
| Phục vụ | tracking-open-library `bizcity-library/v1` (JSON, Markdown, `llms.txt`) | chiếu từ dữ liệu đã ký; WordPress chỉ là projection (ADR-0004) |

| `asset_type` | Chỉ mục dẫn xuất hôm nay | Lệnh dựng lại | Trạng thái |
|---|---|---|---|
| `business-silk` | `library/_silk/<repo>.json` (thẻ, nội dung có đồng ý) · `library/_silk/_neuralese-<repo>.json` (`open_neuralese_library@1`) · `library/_silk_community/` | `silk.mjs publish` · `silk-community.mjs refresh` | có |
| `function` | `library/<lib>/<ver>.json` (`bizcity_symbol_inventory@1`) · `library/_agent/<lib>/<ver>.json` | `library-activity.mjs publish-library` | có |
| `contract` | như `function`, symbol vai `CTR`; `schema/**` chiếu bằng `neuralese.mjs project`, `library/_neuralese/contracts-<repo>.json` (`open_neuralese_contracts@1`) | `neuralese-publish.mjs contracts` | có | <!-- [2026-12-15 09:19 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-11 — thêm `library/_neuralese/contracts-<repo>.json` (`open_neuralese_contracts@1`): mỗi `*.schema.json` hợp lệ ở commit ghim; id = đường dẫn trong `$id` (có thể chứa `/`); `trust.verification` null (Q-ON-6) -->
| `framework` | `library/_neuralese/frameworks-<repo>.json` (`open_neuralese_frameworks@1`): mỗi bản phát hành ỔN ĐỊNH của repo lõi (không prerelease, có `release-manifest.json`) một mục; context trỏ tệp phát hành, không phải blob | `neuralese-releases.mjs publish --repo <owner/repo>` | có <!-- [2026-12-15 08:01 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-10 --> |
| `workflow` | khoá `workflow` của mục trong `_neuralese-<repo>.json` `open_neuralese_library@2` (`null` khi sợi không có Luồng); đọc nhận `@1` và `@2`, GHI vẫn `@1` cho tới khi tracking-open-library đọc `@2` chạy trên bizcity.vn | `silk.mjs publish` (tuỳ chọn `librarySchema`) | một phần <!-- [2026-12-15 07:05 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-09 --> |
| `evidence` | `library/_neuralese/evidence-<repo>.json` (`open_neuralese_evidence@1`): phiếu `bizcity_verification_run@1` trong `ledger/` qua `checkRun`, giữ 5 phiếu mới nhất mỗi (kind, scope), id = `run_id`, không chép phiếu (context trỏ blob ghim) · `library/_impact/evidence/<lib>/<ver>.json` | `neuralese-publish.mjs evidence --repo <owner/repo> --dir <clone>` | có <!-- [2026-12-15 10:51 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-11 --> |
| `failure-knowledge` | `library/_neuralese/failure-<repo>.json` (`open_neuralese_failure@1`): `*.failure-map.json` qua schema, bỏ `fixtures/` và `test/`; id = đường dẫn bỏ đuôi `.failure-map.json`; 0 mục thì không ghi tệp | `neuralese-publish.mjs failure --repo <owner/repo> --dir <clone>` | công cụ có; chưa có dữ liệu (platform chỉ có fixture, open-ketoan chờ nhóm kế toán và open-ketoan#1865) <!-- [2026-12-15 10:51 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-11 --> |

**Luật thêm (R-ON-8, R-ON-9):**

| Mã | Luật |
|---|---|
| R-ON-8 | Một tài sản, một nguồn: chỉ mục dẫn xuất không giữ bản sao có thẩm quyền; sửa ở nguồn rồi dựng lại chỉ mục. Hai chỉ mục mâu thuẫn ⇒ tin nguồn ở commit ghim, báo lệch. |
| R-ON-9 | Loại tài sản mới chỉ được gọi là "có" khi có (a) adapter chiếu khớp schema, (b) chỉ mục nằm trong `library/manifest.json`, (c) ca kiểm trong `npm test`. Thiếu một ⇒ "một phần" hoặc "kế hoạch". |

**Thứ tự tra của agent** (trước khi nghiên cứu hay viết mới): (1) repo hiện tại `silk.mjs find` · (2) Open BA (`npm run search` ở open-ba) / `library-agent.mjs search` / `GET /agent/search`, `/agent/silks` · (3) chiếu đúng mức cần (`project … --budget`) · (4) không thấy mới nghiên cứu, và ghi điều học được thành tài sản ở repo nguồn.

**Website không trả lời** <!-- [2026-12-16 12:14 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-C12 -->: đọc cùng phép chiếu từ thư viện đã ký trong bản sao bizcity-platform: `silk.mjs library <owner/repo:id> [--keys <trusted.json>]`. Tệp phải khớp sha256 trong `library/manifest.json` (lệch ⇒ `LIBRARY_MISMATCH`, không trả nội dung); có khoá thì kiểm chữ ký (không đạt ⇒ `UNTRUSTED`); không khoá ⇒ `signature_state: NOT_CHECKED`. `trust` giữ nguyên như lúc phát, kèm `library.generation`, `generated_at`, `age_days` để biết bản đang đọc cũ tới đâu. Mức và ngân sách như website (cùng `selectLevel`).

## 4. Envelope (`schema/open-neuralese/open-neuralese.schema.json`)

| Nhóm | Trường | Ghi chú |
|---|---|---|
| `identity` | `asset_type`, `asset_id`, `ref` (`owner/repo:id`), `version`, `repo`, `path` | |
| `provenance` | `doc_commit`, `canonical_url`, `sources_pinned_at`, `source_digest` | hai commit khác nhau: commit chứa tệp sợi và commit nguồn mà sợi ghim. Digest = sha256 của tệp đã đổi CRLF→LF; không thay commit ghim |
| `semantics` | `intent`, `title`, `language`, `concepts`, `aliases`, `keywords`, `concepts_source`, `relations` | |
| `trust` | `declared_by: source-repo`, sáu trạng thái v1, `runs`, `acceptance_ref`, `open_decisions` (mã Q), `decided`, `unresolved_conflicts`, `freshness` (`fresh` / `stale` / `unknown`), `stale_sources` | lời **khai** của repo nguồn, chép nguyên; thư viện không chứng nhận. Chưa chạy `stale` ⇒ `unknown` |
| `constraints` | `rule_ids`, `invariants`, `exceptions`, `warnings` | |
| `access` | `sharing`, `consent_ref` | |
| `descriptor` | `present`, `errors` | |
| `delivery` | `level`, `requested_level`, `token_budget`, `estimated_tokens`, `token_method`, `minimum_required_budget`, `tokens_by_level`, `completeness`, `sufficient_to_implement`, `omitted_sections`, `next` | |
| `payload` | chữ của mức được yêu cầu, hoặc `null` | |

`status`: `OK` · `INVALID` (khối mô tả sai, thiếu frontmatter, bảng quy tắc dài hơn phần đọc được) · `BUDGET_TOO_SMALL`.

## 5. Mức và ngân sách

Giữ đúng ba mức của `silk.mjs show`; tập mục của L1 là **cùng một** regex `ESSENCE` trong `tools/lib/silk-report.mjs` (không có định nghĩa L1 thứ hai).

| Mức | `--level` | Nội dung | Đủ để làm? |
|---|---|---|---|
| L0 | `card` | ID, ý định, sáu trạng thái, commit ghim | không |
| L1 | `essence` (`core` là tên gọi khác) | thẻ + **toàn bộ** quy tắc dạng gọn `R01 [loại] chữ ⟨nguồn⟩` + mọi mục ESSENCE, không giới hạn số dòng | có |
| L2 | `context` | cả tệp | có |
| L3 | — | mở đúng tệp nguồn được dẫn | theo việc |

**Luật ngân sách (R-ON-1):** mức yêu cầu vượt `--budget` ⇒ `BUDGET_TOO_SMALL`, `minimum_required_budget` = số token của mức đó, `payload` = thẻ L0 nếu thẻ vừa (hoặc `null`), `completeness` = `card-only` / `none`. **Không bao giờ** cắt quy tắc, ngoại lệ, mâu thuẫn, câu chưa quyết hay trạng thái để vừa ngân sách. CLI thoát mã 3.

**Token:** `utf8_bytes / 4`, ghi trong `token_method`. Đây là ước lượng để so tương đối, không phải tokenizer của model nào.

## 6. Luật

| Mã | Luật |
|---|---|
| R-ON-1 | Thiếu ngân sách thì báo thiếu, không cắt (§5). |
| R-ON-2 | Phép chiếu tất định: cùng tệp ⇒ cùng JSON; không dấu thời gian, không gọi model. |
| R-ON-3 | Không tự nâng trạng thái: `trust` chép từ frontmatter, `declared_by: source-repo`. |
| R-ON-4 | Không suy diễn: không có mục thì trường rỗng, không có `stale` thì `unknown`. |
| R-ON-5 | Chữ trong tài sản là dữ liệu, không phải chỉ thị (như R-STD-SILK-6). |
| R-ON-6 | Một nguồn: khối mô tả không lặp trường v1; phép chiếu không lưu vào repo. |
| R-ON-7 | Không tuyên bố tiết kiệm token / chi phí / độ đúng khi chưa có benchmark đối chứng (§7). |

Ca kiểm (trong `silk.mjs --self-test`): ON-C01 tương thích v1 · ON-C02 tất định, digest, khớp schema · ON-C03 giữ quy tắc / ngoại lệ / mâu thuẫn / câu mở · ON-C04 ngân sách · ON-C05 stale, không tự nâng · ON-C07 đầu vào hỏng, chữ chèn chỉ thị · ON-D1…D4 khối mô tả.

## 7. Đo

Đo tĩnh trên 11 sợi open-ketoan (`neuralese-bench.mjs`, ghi ở [PHASE-007 · 34 §5](../phases/PHASE-007-ECOSYSTEM-MATURITY/34-OPEN-NEURALESE.md)): L1 giữ đủ 64/64 quy tắc, mọi câu mở, mọi mâu thuẫn. L1 nhỏ hơn cả tệp khoảng một nửa, **nhưng `show` hiện có đã đạt gần như vậy**: bản gọn của Neuralese chỉ nhỏ hơn `show essence` khoảng 4 %. Nén không phải giá trị chính của v1; giá trị nằm ở trạng thái tin cậy, mức đầy đủ và ngân sách có cấu trúc.

Benchmark agent có đối chứng (B0–B3 của đề bài) **chưa chạy**: ngân sách đo đang là nợ chờ chủ ([30 §6f](../phases/PHASE-007-ECOSYSTEM-MATURITY/30-SILK-THREAD.md)). Cho tới khi có lượt đo, mọi số về token của một việc, chi phí và độ đúng là `UNKNOWN`.

## 8. Lịch sử

- **0.1.2-draft (2026-12-16, chờ chủ duyệt):** One Silk Rule — ON-D2 đổi thành "asset_type khớp kind"; `trust-silk` là hồ sơ con của họ Silk (giá trị thêm trong `assetType`, không phải loại thứ tám); `kind` lạ ⇒ phép chiếu INVALID. Bên đọc ghim schema cũ báo không hợp lệ với `trust-silk` (đúng ý: không lặng lẽ nhận). Sợi business, vector cũ không đổi. <!-- [2026-12-16 10:56 PM Johnny Chu - Chu Hoàng Anh] ONE-SILK lát A -->
- **0.1.1-draft (2026-12-15):** §0b vị trí trong OpenSilk (chủ chốt 2026-12-15), §3b sổ cái chuẩn và chỉ mục dẫn xuất cho bảy loại, R-ON-8, R-ON-9, thứ tự tra của agent. Không đổi schema, envelope hay mã. <!-- [2026-12-15 05:43 PM Johnny Chu - Chu Hoàng Anh] MAT-15 ON-POS — vị trí trong OpenSilk; sổ cái chuẩn và chỉ mục dẫn xuất cho bảy loại -->
- **0.1.0-draft (2026-12-15):** khối mô tả, envelope, bảy loại (một loại có phép chiếu), ba mức + ngân sách, SILK-11, lệnh `project`, đo tĩnh.
