# `bizcity_library_activity@1` + `bizcity_library_manifest@1` — Sự kiện cộng đồng và manifest xuất bản của Bizcity Open Library

<!-- [2026-12-11 01:12 PM Johnny Chu - Chu Hoàng Anh] LCL-C01 — chuẩn mới, trụ cột T7: hợp đồng sự kiện + manifest ký của PHASE-005 · 32 (đặc tả V4, chủ duyệt về nguyên tắc 2026-12-11) và ADR-0004. Chỉ hợp đồng + bộ kiểm; chưa có publisher ký thật, plugin hay webhook. -->

> **Phiên bản:** 0.3.0-draft · 2026-12-11 <!-- [2026-12-11 06:37 PM Johnny Chu - Chu Hoàng Anh] LCL-C05 — 0.3.0: góc nhìn agent, tra cứu, ứng viên cải tiến (§3b) --> · trước đó 0.2.0-draft <!-- [2026-12-11 01:32 PM Johnny Chu - Chu Hoàng Anh] LCL-C02 — 0.2.0: bộ chuẩn hoá (R-LA-12), replay (R-LA-13), sổ library/_activity/ --> · **Trạng thái:** Bản nháp. Bên phát tham chiếu + sổ chỉ thêm ở bizcity-platform đã chạy (pilot open-silk → open-ketoan); chưa có bên nhận WordPress; publisher ký thật chờ Q-LCL-12, plugin chờ Q-LCL-9…11.
> **Máy đọc:** [`schema/library-activity/library-activity.schema.json`](../../schema/library-activity/library-activity.schema.json) · vector [`schema/library-activity/vectors/library-activity.vectors.json`](../../schema/library-activity/vectors/library-activity.vectors.json) · bộ kiểm `node tools/library-activity.mjs`
> **Đứng cạnh:** [CODE-QUALITY](BIZCITY-CODE-QUALITY-v1.md) §10 (bộ trích symbol, `library/`) · [VERIFICATION-RUN](BIZCITY-VERIFICATION-RUN-v1.md) (bằng chứng — sự kiện chỉ **trỏ** tới, không chép) · [ADR-0004](../adr/ADR-0004-cpt-la-projection-so-su-kien-rieng.md) (CPT là projection, sổ sự kiện riêng) · [PHASE-005 · 32](../phases/PHASE-005-LEAN-CODE/32-COMMUNITY-TRACKING-SECURITY.md)

## 0. Một câu

Mọi hoạt động của thư viện (PR, merge, release, tài sản đổi / dùng lại / xác minh, thảo luận, đồng bộ) là **một sự kiện chỉ thêm, có khoá, truy được về nguồn**. Mọi snapshot xuất bản đi kèm **một manifest** liệt kê băm từng tệp, ký bằng khoá mà bên đọc giữ riêng. Không có chữ ký kiểm được bằng khoá tin cậy thì chưa có nguồn gốc, chỉ có tệp nguyên vẹn.

## 1. Phạm vi

- **Có:** hình một sự kiện, khoá khử trùng, luật tin cậy (ai được nói "đã xác minh"), luật chữ an toàn, hình manifest, cách ký / kiểm, hình tệp khoá tin cậy.
- **Không:** webhook, hàng đợi, bảng WordPress, CPT, UI, xếp hạng (PHASE-005 · 32 §3–§5, lát C03+); cách lưu sự kiện (bên hiện thực quyết, giữ bất biến ở §2); chọn khoá / danh tính workflow ký (Q-LCL-12).

## 2. Sự kiện `bizcity_library_activity@1`

Trường bắt buộc theo · 32 §3: `event_id`, `source` (`github | platform | wordpress | opt_in_runtime`), `upstream_key`, `repo_id` (số GitHub bất biến), `repo_slug`, `event_type` (20 loại), `occurred_at`, `received_at` (UTC), `asset_ids[]` (mã công khai `<gói>[/<lối vào>]#<tên>`), `source_sha` (hoặc `null` + `source_sha_reason`), `pr_number`, `release`, `source_ref`, `public_actor_ids[]`, `provenance`, `verification_state`, `visibility`, `payload_hash`, `schema_version`. Tuỳ chọn: `published_at`, `evidence_ref`, `supersedes`, `summary` (≤ 280 ký tự).

Bộ kiểm báo R-LA-1 / R-LM-1 bằng mã `schema`.

| Luật | Nội dung |
|---|---|
| R-LA-1 | Đúng khuôn; trường lạ bị từ chối (không có `title` thô, `body`, `html_url`). |
| R-LA-2 | `event_id = act_` + 32 hex đầu của `sha256(canon([source, repo_id, upstream_key]))` — cùng khoá ⇒ cùng mã; bên nhận khoá unique trên khoá này (idempotent). |
| R-LA-3 | `source_sha` `null` ⇔ có `source_sha_reason`. |
| R-LA-4 | Loại ↔ trường: `pr.*` từ github, có `pr_number`; `pr.merged` / `release.published` có SHA; `release.published` có `release`; `asset.*` có ít nhất một tài sản; `asset.fixed / optimized / verified / verification_failed` có `evidence_ref` (không suy từ tiêu đề PR); `discussion.*` từ wordpress / github; `sync.*` từ platform / wordpress. |
| R-LA-5 | **Tự khai không bao giờ là verified.** `verified` phải ở cả `provenance` và `verification_state`, chỉ từ github / platform; `declared` không verified; PR chưa merge / đóng không merge không verified; `asset.verified` ⇒ verified, `asset.verification_failed` ⇒ failed. |
| R-LA-6 | Chữ an toàn ở **mọi** chuỗi: không email, bí mật, JWT, DSN, đường dẫn máy (LEAKS của R-VR-9), ký tự điều khiển / ẩn / đảo chiều, U+FFFD. `summary` là chữ thuần: không `<` `>`, không URL. `source_ref` / `evidence_ref` là **locator có kiểu**, không URL — URL dựng từ cấu hình phía đọc. `redacted` ⇒ không `summary`. |
| R-LA-7 | `occurred_at` không sau `received_at` quá 5 phút; `published_at` không trước `occurred_at`. |
| R-LA-8 | Một sự kiện ≤ 8 KiB (dạng chuẩn hoá). |
| R-LA-9 | Người là mã số (`gh:<id>`, `wp:<id>`), không handle / email; mỗi người kèm **vai** (`opener`, `author`, `reviewer`, `merger`, `releaser`, `domain_contributor`, `commenter`, `moderator`) — người merge không phải tác giả. `wp:` chỉ trong sự kiện nguồn wordpress. Sửa / rút lại = sự kiện mới có `supersedes`, không trỏ chính nó. |
| R-LA-10 | Lô: cùng khoá + cùng `payload_hash` ⇒ một sự kiện (bỏ bản trùng); cùng khoá + khác băm ⇒ **xung đột**, đưa vào quarantine, không ghi đè. |
| R-LA-11 | Tệp nhận: UTF-8 nghiêm (byte hỏng ⇒ từ chối), bỏ BOM, JSON một / mảng / JSONL; rỗng ⇒ từ chối. |

## 3. Manifest `bizcity_library_manifest@1`

Trường: `template_versions` (khuôn của các tệp), `repo_id`, `repo_slug`, `snapshot` (`merged | release` — merge ≠ release), `release`, `source_sha`, `publisher` (repo, SHA, công cụ, phiên bản), `generation`, `scope_hash`, `files[]` (`path`, `size`, `sha256`), `evidence_refs[]`, `generated_at`, `signature?` (`ed25519`, `key_id`, `value`).

| Luật | Nội dung |
|---|---|
| R-LM-1 | Đúng khuôn; phiên bản khuôn lạ bị từ chối. |
| R-LM-2 | Đường tệp tương đối, dưới `library/`, không `..`, không tuyệt đối / ký tự lạ; xếp tăng, không trùng. |
| R-LM-3 | `scope_hash = sha256:` của `canon(files)`. |
| R-LM-4 | `snapshot: release` ⇔ có `release`; `merged` ⇒ `release: null`. |
| R-LM-5 | Kiểm trên đĩa: mỗi tệp đúng cỡ + sha256. |
| R-LM-6 | Chữ an toàn như R-LA-6. |
| R-LM-7 | Chữ ký: ed25519 trên `canon(manifest bỏ signature)`, kiểm bằng **tệp khoá tin cậy `bizcity_library_trusted_keys@1` đưa vào từ ngoài** (không bao giờ từ manifest hay thư mục tải về). Kết quả: `VERIFIED`, `UNSIGNED`, `UNTRUSTED_KEY`, `REVOKED_KEY`, `WRONG_PUBLISHER` (khoá không thuộc publisher ghi trong manifest), `BAD_SIGNATURE`; sai khuôn / lệch tệp ⇒ `QUARANTINED`. Chỉ `VERIFIED` được promote. `UNSIGNED` không bao giờ hiện là đã xác minh. |

Khoá riêng **không nằm trong repo**: `sign` từ chối khoá trong cây repo. Khoá trong vector chỉ có phần công khai, sinh một lần, không dùng cho bản xuất bản thật.

## 3a. Bên phát, sổ, replay (0.2.0)

| Luật | Nội dung |
|---|---|
| R-LA-12 | **Chuẩn hoá GitHub** (`fromGithub`, bản tham chiếu cho plugin): chỉ `pull_request` / `pull_request_review`; repo phải có trong `library/repos.json` khớp **cả** `repo_id` lẫn slug; PR vào nhánh mặc định; số / SHA / giờ sai kiểu ⇒ từ chối. Không đọc body, comment, URL, handle. Khoá theo sự thật: `pr/<n>/opened`, `pr/<n>/updated/<head>`, `pr/<n>/edited/<giờ>`, `pr/<n>/reopened/<giờ>`, `pr/<n>/merged` (webhook: observed / pending), `pr/<n>/merged/api` (REST: verified), `pr/<n>/closed/<giờ>`, `pr/<n>/review/<id>`. `payload_hash` băm **sự thật của khoá**, không băm body ⇒ giao lại (kể cả tiêu đề đổi) = trùng, không xung đột. Tiêu đề chỉ vào `summary` khi là chữ thuần an toàn, không thì bỏ (không sửa hộ). Hành động khác (labeled, assigned…) ⇒ bỏ qua. |
| R-LA-13 | **Replay** (`project`): bỏ sự kiện sai khuôn; khử trùng theo khoá; khoá có hai băm ⇒ **mọi** bản của khoá vào quarantine (không chọn theo thứ tự đến); sự kiện bị `supersedes` mất tác dụng; gấp theo `(occurred_at, event_id)`; bản phát hành mới nhất theo semver (sự kiện cũ đến muộn không làm lùi); PR đã merged không bị sự kiện mở / đóng sau làm lùi. `hash = sha256(canon(state))` — không phụ thuộc thứ tự nhận hay số bản trùng. Plugin phải ra cùng băm trên cùng sổ. |

Bên phát của platform (nguồn `platform`, observed — máy trích, không ai khai): biên nhận `bizcity_symbol_changes@1` ⇒ `asset.created / removed / changed` (+ `release.published`); cạnh dùng lại tĩnh `bizcity_library_uses@1` ⇒ `asset.reused` cho **cạnh mới** (phân giải được theo phiên bản ghim ⇒ verified; chưa ⇒ observed). Sổ chỉ thêm ở `library/_activity/<repo>.jsonl` (mỗi repo nguồn của sự kiện một tệp), `projection.json` là kết quả replay — SC-LA-4 trong `npm test` kiểm khuôn, không trùng, không xung đột, projection khớp.

<!-- [2026-12-11 05:29 PM Johnny Chu - Chu Hoàng Anh] LCL-C03 --> **Manifest của `library/`** (bên đọc: plugin [tracking-open-library](https://github.com/hoanganh8389/tracking-open-library)): `publish-library --write` ⇒ `library/manifest.json`, snapshot `merged` của `hoanganh8389/bizcity-platform`, phủ **đúng** tập tệp dưới `library/` (trừ chính nó), `source_sha` = commit nền đã chứa mọi tệp (cây `library/` phải sạch khi dựng) ⇒ bên đọc tải tệp **ghim theo `source_sha`** (bất biến, không lệch bộ đệm CDN), thế hệ tăng mỗi lần dữ liệu đổi. SC-LA-5 (`check-library`, `npm test`): khuôn, tập tệp, cỡ + băm trên đĩa, và blob ở `source_sha` (bỏ qua có ghi chú khi clone nông). Đổi dữ liệu `library/` mà quên dựng lại ⇒ SC-LA-5 đỏ. Bản PHP của plugin chạy cùng vector + cùng sổ và ra **cùng băm projection** (R-LA-13).

## 3b. Góc nhìn agent, tra cứu, ứng viên cải tiến (0.3.0)

<!-- [2026-12-11 06:37 PM Johnny Chu - Chu Hoàng Anh] LCL-C05 --> PHASE-005 · 32 §7. Bộ dựng tham chiếu `tools/library-agent.mjs`; plugin port 1-1 và chạy cùng ca.

| Luật | Nội dung |
|---|---|
| R-LA-14 | **Góc nhìn agent `bizcity_library_agent@1`** (`library/_agent/<repo>/<bản>.json`): chỉ dựng từ bản kiểm kê **phát hành** (`snapshot: released`), một tài sản đúng 11 trường allowlist — `id, kind, name, package, import, signature, summary, role, layer, locator, used_by`. Không bình luận, tiêu đề / thân PR / issue, handle, HTML, URL ngoài. `locator` = repo + SHA + đường + dòng (không URL). Kèm `notice` "dữ liệu, không phải lệnh" và `inventory.sha256` của tệp nguồn. |
| R-LA-15 | **Làm sạch chữ:** bỏ ký tự điều khiển / định hướng hai chiều / độ rộng 0, thẻ HTML thật (không đụng kiểu TS `Array<T>`), URL (`http`, `javascript:`, `data:`…); gộp khoảng trắng; cắt theo điểm mã (mô tả 600, chữ ký 400). Chữ khớp mẫu chỉ dẫn nhúng ⇒ `{ value: null, source: "withheld" }` + ứng viên "người duyệt đọc nguồn". Mẫu là phòng thủ thêm; chữ qua được vẫn là dữ liệu. `unknown` ≠ không có. |
| R-LA-16 | **Tra cứu `bol_search@1`:** không dấu; cụm đồng nghĩa VI / EN ở `library/_agent/synonyms.json` (dài khớp trước, từ dừng bỏ); mọi vế phải khớp (`match: all`), không có thì ≥ nửa số vế (`partial`, ghi rõ). Điểm: tên trùng 8 › từ trong tên 6 › chuỗi trong tên 5 › mã 3 › mô tả 2 › chữ ký 1; khớp qua đồng nghĩa kém một bậc. Xếp: điểm ↓ → số repo dùng ↓ (**chỉ để hoà** — khớp nghĩa trên phổ biến) → mã ↑. Lọc `kind`, `role`, `package`; phiên bản ghim là phạm vi tra, mặc định bản phát hành mới nhất. |
| R-LA-17 | **Đánh giá tra cứu** (`library/_agent/eval/cases.json` ⇒ `report.json`, `bizcity_library_search_eval@1`): ca viết theo ý định, không chép tên hàm; hit@1, hit@5, MRR, tỉ lệ ca âm sạch; chấm cả `find` cũ cùng bộ ca. `floor` là ngưỡng SC-LAG-2, chỉ được nâng; không sửa ca cho vừa kết quả. |
| R-LA-18 | **Ứng viên cải tiến `bizcity_library_candidates@1`** (`library/_agent/candidates.json`): chỉ tín hiệu đo được — tài sản đang được dùng thiếu mô tả / vai, chữ bị giữ, repo dùng ghim bản mà chữ ký đã đổi, cùng chữ ký khác mã, ca tra trượt. Mỗi ứng viên: tín hiệu, việc, tài sản, lý do, bằng chứng trỏ nguồn; `status: proposed`. Ưu tiên = luật thứ tự công khai (số repo dùng ↓ → loại việc → mã), không trọng số. Tín hiệu chưa đo liệt kê ở `not_measured`, không bịa. Danh sách **không sửa mã**: người phụ trách chuyển thành issue; agent chỉ nhận việc đã duyệt. |

SC-LAG-0 (`--self-test`: vector làm sạch / chỉ dẫn nhúng / tra cứu), SC-LAG-1 (tệp `library/_agent/` = dựng lại từ nguồn, không tệp thừa), SC-LAG-2 (đánh giá ≥ `floor`) trong `npm test`. `library/_agent/` nằm trong manifest `library/` (SC-LA-5) ⇒ plugin nhận qua cùng đường đồng bộ đã kiểm; agent đọc tệp tĩnh khi website không chạy.

## 4. Lệnh

```bash
node tools/library-activity.mjs --self-test     # SC-LA-1 (64 vector, 15 đột biến) · SC-LA-2 (dựng / ký / kiểm / tệp trên đĩa) — trong npm test
node tools/library-activity.mjs check <tệp.json|.jsonl>…
node tools/library-activity.mjs manifest --repo-slug o/r --repo-id N --source-sha <sha> --snapshot release --release <v> --generation N --files library/…
node tools/library-activity.mjs sign --manifest m.json --key <pem ngoài repo> --key-id <id>
node tools/library-activity.mjs verify --manifest m.json --dir . --keys <khoá tin cậy> [--allow-unsigned]
node tools/library-activity.mjs from-changes <changes.json>… [--repo <dir>] [--append]   # --append ⇒ library/_activity/, bỏ bản đã có, xung đột ⇒ dừng
node tools/library-activity.mjs releases <repo> [--repo <dir>] [--append]
node tools/library-activity.mjs from-uses --new u.json [--old u.json] [--repo <dir>] [--append]
node tools/library-activity.mjs from-github <payload.json> --event pull_request [--via api]
node tools/library-activity.mjs replay [<tệp>…] [--json] [--write]   # SC-LA-3 (23 ca GitHub + fixture đã ký) trong --self-test · SC-LA-4: check-library
node tools/library-activity.mjs publish-library [--write]           # library/manifest.json (sau khi commit dữ liệu) · SC-LA-5: check-library
node tools/library-agent.mjs build [--write]                       # library/_agent/: góc nhìn agent, eval/report.json, candidates.json (R-LA-14…18)
node tools/library-agent.mjs check                                 # SC-LAG-1 + SC-LAG-2 (npm test); --self-test: SC-LAG-0
node tools/library-agent.mjs search "<câu>" [--repo r] [--release v] [--kind k] [--role R] [--json]
```

## 5. Chưa có (không ghi "đạt")

- Publisher ký thật trên nhánh bảo vệ (chờ Q-LCL-12; GitHub Actions đang khoá thanh toán). Fixture `tools/fixtures/library-activity/publish/` chứng minh luồng ký + kiểm + replay bằng khoá dùng một lần.
- Bên nhận webhook (HMAC, hàng đợi, sổ `bol_events`, CPT) đã có ở plugin tracking-open-library (LCL-C03) <!-- [2026-12-11 05:29 PM Johnny Chu - Chu Hoàng Anh] LCL-C03 -->, **chưa cài** trên bizcity.vn và chưa nối webhook GitHub thật (Q-LCL-11).
- Loại sự kiện cho **cạnh dùng lại bị bỏ** (hiện chỉ đếm).
- <!-- [2026-12-11 06:37 PM Johnny Chu - Chu Hoàng Anh] LCL-C05 --> Tra cứu ngữ nghĩa (vector) và tra cứu thật của agent: `bol_search@1` là so chữ + đồng nghĩa; số lượt agent tra / không thấy chưa đo (C07, tự nguyện). Tín hiệu "nợ theo tài sản", "hay lỗi", "logic giống nhau giữa repo", "hiệu năng" chưa có nguồn ⇒ `not_measured`.
- Chuỗi băm sự kiện trước (`prev_hash`): · 32 §3 để "tuỳ giai đoạn"; thêm ở bản sau khi có mốc lưu độc lập.
