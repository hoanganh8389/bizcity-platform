# PHASE-005 · 32 — Bizcity Open Library: Community Intelligence & Secure Tracking (V4)

<!-- [2026-12-11 12:08 AM Johnny Chu - Chu Hoàng Anh] LCQ-07 — nhập đặc tả V4.0-draft của chủ (2026-12-11, "duyệt, merge nhé"): tracking cộng đồng, bảo mật, vòng tự cải tiến của agent. Mở rộng PHASE-005 · 30, không thay Q-LCL-1…8. -->

**Trạng thái:** đặc tả **chủ duyệt về nguyên tắc 2026-12-11**; **chưa triển khai, chưa đo SLO**. Các lát LCL-C01…C07 (§9) mỗi lát vào `main` qua PR riêng có bằng chứng. Không thay các quyết định Q-LCL-1…8 ([· 30 §3](30-THU-VIEN-NANG-LUC-SONG.md#3-quyết-định-của-chủ-q-lcl--chốt-2026-12-10)) về allowlist, ghi công, advisory → enforced.

Phần A là đặc tả của chủ, giữ nguyên ý. Phần B đối chiếu với những gì đã có trên `main` (2026-12-11) và các câu còn chờ chủ.

---

## Phần A — Đặc tả V4.0-draft (chủ, 2026-12-11)

**Repo plugin dự kiến:** `hoanganh8389/tracking-open-library` · **Public:** `https://bizcity.vn/tracking-open-library/` · tài liệu API ở `/developers/`.

> Đổi 2026-12-11 <!-- [2026-12-11 08:14 PM Johnny Chu - Chu Hoàng Anh] Q-LCL-10 -->: tài liệu API công khai ở `https://bizcity.vn/open-library/`; nhắc tới `/developers/` trong tài liệu này trước ngày đó là đường cũ.

### 1. Ý định của người sáng lập

Xây cộng đồng mở nơi mỗi function là tài sản tri thức có chủ sở hữu, định danh, lịch sử, hợp đồng, phiên bản, bằng chứng, người đóng góp và mức độ sử dụng. Càng nhiều contributor cùng agent phát triển thì thư viện càng tốt, ít trùng hơn và người đóng góp càng được ghi nhận. Mọi hoạt động truy được về GitHub. Không biến bảng xếp hạng thành cuộc đua LOC, số commit hay số function tạo mới.

Vai trò: **bizcity-platform** = điều phối, hướng dẫn, chủ canon, nơi xuất bản, bộ kiểm chuẩn. **Repo nguồn** = chủ mã. **GitHub** = nguồn sự thật của mã, PR, review, release và artifact đã duyệt. **WordPress** = mô hình đọc (projection), lớp cộng đồng, nơi khám phá công khai; là nguồn gốc riêng cho bình luận / phản hồi của WP, không được sửa lịch sử GitHub. Evidence / Failure Ledger là nguồn kết quả kiểm chứng / lỗi, không có bản thứ hai. Plugin **không có quyền ghi vào GitHub** ở MVP. Không đặt WordPress vào đường ghi sổ hay đường chạy của app.

### 2. Chu trình sự kiện và trạng thái

1. Contributor dùng `library-first` theo phiên bản đã ghim; ghi biên nhận tra cứu / dùng lại / mở rộng / mới, mã tài sản, SHA nguồn, PR, hợp đồng, test. Biên nhận tự khai luôn tách khỏi kết quả kiểm máy.
2. PR mở / cập nhật / review: webhook phát hoạt động `proposed`, không đưa nội dung PR / fork / comment vào tri thức tin cậy. Chỉ hiện tiêu đề dạng chữ thuần đã lọc và link GitHub. PR đóng không merge = `closed_unmerged`.
3. CI không tin mã PR: job đọc / test mã không có secret, không quyền ghi; publisher tách riêng, chỉ chạy công cụ đã ghim trên nhánh mặc định được bảo vệ. Không checkout / chạy mã không tin cậy trong `pull_request_target` hay `workflow_run` có quyền. Không đưa tiêu đề / comment vào shell hay template thực thi.
4. Merge: lấy trạng thái merge và merge SHA từ GitHub API, xác minh repo ID / ref trong allowlist, commit thuộc nhánh mặc định; chạy bộ trích trên đúng SHA, lấy metadata ngữ nghĩa, chênh lệch dùng lại tĩnh, PR / Journal, Evidence / Failure. **Dùng công cụ symbol-inventory / LCQ và khuôn có sẵn; mở rộng, không viết lại.**
5. Publisher xuất snapshot `merged` theo commit SHA; snapshot release tách riêng, gắn tag + SHA. Merge ≠ release. Phiên bản chính xác, không dùng "latest" thay lock. Snapshot cũ bất biến; tài sản ngừng / bỏ có tombstone; sửa bằng sự kiện mới. Metadata bổ sung chỉ đổi qua duyệt. Kho nội bộ và allowlist công khai tách biệt.
6. Publisher tạo manifest **ký / attest** từ workflow tin cậy: phiên bản khuôn, repo ID bất biến, SHA nguồn, SHA publisher, số thế hệ, băm phạm vi, kích thước + SHA256 từng tệp, tham chiếu bằng chứng, giờ sinh. Chữ ký kiểm độc lập bằng khoá tin cậy lưu ngoài dữ liệu tải về; checksum đơn thuần không chứng minh nguồn. Chỉ promote khi kiểm đủ; không giả PASS.
7. WP nhận webhook rồi xếp hàng; worker kéo manifest / artifact đúng SHA từ host + đường đã cấu hình, không kéo URL trong payload. Ghi hoạt động chỉ thêm, khử trùng, dựng CPT staging, đối soát, chuyển thế hệ hoạt động nguyên tử. Thế hệ lỗi ⇒ vẫn phục vụ bản tốt gần nhất, hiện STALE / QUARANTINED.
8. Đối soát định kỳ bằng cursor + cửa sổ chồng lấn, phân trang / ETag / giới hạn tần suất của GitHub API; xử lý sự kiện đến sai thứ tự theo nguồn, không để sự kiện cũ đè release mới. Poll snapshot khi webhook merge đến trước artifact. Dựng lại projection từ manifest + sổ, kiểm số đếm / băm. Retry lùi dần có jitter, dead letter / quarantine, admin replay có xác thực. Không chạy nặng trong HTTP request.

Loại sự kiện: `pr.opened`, `pr.updated`, `pr.reviewed`, `pr.merged`, `pr.closed_unmerged`, `asset.created`, `asset.changed`, `asset.fixed`, `asset.optimized`, `asset.deprecated`, `asset.removed`, `asset.reused`, `asset.verified`, `asset.verification_failed`, `release.published`, `discussion.created`, `discussion.updated`, `discussion.removed`, `sync.failed`, `sync.recovered`. Chỉ gắn `fixed` / `optimized` khi PR và bằng chứng có quan hệ được kiểm, không suy từ tiêu đề.

**SLO đề xuất (đo trước, chưa đạt):** p95 webhook hợp lệ → hoạt động hiện ≤ 60 s (tách thời gian CI); p95 artifact xuất bản → WP hiện ≤ 120 s; đối soát đủ theo giờ, kiểm sâu hằng ngày bằng cron / worker thật (không dựa WP-Cron theo lượt truy cập); ACK webhook sau khi xếp hàng bền vững < 10 s, chưa lưu thì không trả thành công; RPO / phục hồi kiểm bằng replay fixture. Hiện công khai độ tươi, lần thành công cuối, độ trễ hàng đợi, độ phủ, SHA nguồn. Webhook là tín hiệu, không là chứng cứ duy nhất; mất webhook không mất dữ liệu cuối cùng. Không quảng cáo "realtime tuyệt đối".

### 3. Mô hình dữ liệu: CPT cho tài sản, sổ riêng cho sự kiện

CPT / taxonomy / bình luận WP cho UX công khai, SEO, kiểm duyệt, permalink. **Không** dùng `postmeta` làm kho sự kiện tần suất cao hay cơ chế unique / idempotency. CPT là projection, dựng lại được. **Một plugin duy nhất**, dùng lại shortcode `[bizcity_open_library]` hiện có ở bizcity-web qua migration / adapter; không hai nguồn danh mục.

| CPT (post_type ≤ 20 ký tự) | Định danh / mục đích |
|---|---|
| `bol_library` | repo ID bất biến; tên thư viện, URL repo, phạm vi, release mới nhất, sức khoẻ đồng bộ |
| `bol_asset` | `asset_id` ổn định + repo chủ; function / class / action / hợp đồng, hồ sơ, permalink; một CPT mỗi tài sản, không mỗi phiên bản |
| `bol_release` | repo ID + phiên bản + SHA nguồn; manifest, thay đổi, tương thích |
| `bol_contributor` | GitHub numeric user ID; handle / avatar công khai (host allowlist hoặc proxy cục bộ an toàn), vai, công đã xác minh; tách user WP / dữ liệu riêng |
| `bol_discussion` (tuỳ chọn) | luồng thảo luận khi bình luận WP không đủ; MVP dùng bình luận WP trên asset / release + link GitHub Discussion |

Taxonomy: `bol_role` (16 nhóm LCQ), `bol_kind`, `bol_domain`, `bol_status`, `bol_language`, `bol_keyword` — enum trắng / giới hạn số lượng, không để đầu vào tự sinh term. Metadata đăng ký kiểu / khuôn, không lộ qua REST chung. CPT có quyền riêng: tác giả thường không sửa projection của GitHub; chỉ dịch vụ đồng bộ; quản trị kiểm duyệt tách quyền. Permalink ổn định `/tracking-open-library/<library>/<asset-slug>/` (hoặc tương đương), đổi tên ⇒ alias redirect. Phiên bản qua query / path tường minh; URL không bao giờ là đích tải.

**Bảng kỹ thuật tối thiểu** (tiền tố WP, dbDelta / migration, phạm vi multisite rõ):

- `bol_events` — sự kiện chuẩn hoá chỉ thêm; unique `(source, repo_id, upstream_event_key)`; chỉ mục `occurred_at`, asset, repo, loại; link nguồn, trạng thái bằng chứng, băm payload, số thứ tự, (tuỳ giai đoạn) băm sự kiện trước. Không lưu body webhook nhạy cảm vô hạn. Giờ UTC; ngày trên bảng điều khiển theo Asia/Ho_Chi_Minh (đổi được, có nhãn). `received_at`, `occurred_at`, `published_at` tách.
- `bol_sync_queue` — unique `delivery_id` + khoá việc; `retry_count`, `next_attempt_at`, trạng thái, hạn lease, mã lỗi đã làm sạch. Enqueue / claim nguyên tử. Replay cùng ID phải cùng băm body; lệch ⇒ quarantine. Khác ID cùng nghĩa ⇒ khử trùng theo khoá miền.
- `bol_asset_versions` — khoá asset / phiên bản / commit bất biến, dấu vân chữ ký / triển khai, con trỏ bằng chứng + artifact, giữ nguồn gốc.
- `bol_metric_daily` — tổng hợp dẫn xuất theo ngày, asset, vai, repo dùng, phiên bản, loại số đo, phạm vi, độ phủ, nguồn gốc; dựng lại được. MVP quy mô nhỏ có thể tính thẳng từ sổ.
- `bol_generations` — con trỏ staged / active / failed + băm manifest; chuyển active nguyên tử; test sập máy giữa ghi / kích hoạt. Không tạo bảng nếu công cụ WP sẵn có (vd Action Scheduler đã duyệt) đáp ứng cùng bất biến.

Sổ chỉ thêm về logic: sửa / rút lại = sự kiện mới trỏ sự kiện cũ. Chuỗi băm chỉ "phát hiện được sửa" khi có mốc lưu độc lập (manifest ký trên GitHub); không tự xưng "không sửa được". Quy trình riêng tư / kiểm duyệt cho phép che nội dung hay dữ liệu cá nhân có kiểm toán; giữ tối thiểu digest / event ID khi hợp pháp. Body webhook để gỡ lỗi chỉ giữ ngắn hạn, mặc định không lưu.

**Hợp đồng sự kiện đề xuất `bizcity_library_activity@1`** — bắt buộc: `event_id`, `source` (`github|platform|wordpress|opt_in_runtime`), `upstream_key`, `repo_id`, `repo_slug`, `event_type`, `occurred_at`, `received_at` (UTC), `asset_ids[]`, `source_sha` (hoặc null + lý do), `pr_number` / `release` (nullable), `source_ref` (locator bất biến có kiểu; URL dựng từ cấu hình), `public_actor_ids[]`, `provenance` (`observed|declared|verified|unknown`), `verification_state`, `visibility`, `payload_hash`, `schema_version`. Không email, token, prompt thô, input / output runtime, đường dẫn máy, mã đơn vị / khách. Tóm tắt chữ an toàn có giới hạn độ dài. Có vector cho dữ liệu hỏng, trường lạ, trùng khoá, quá cỡ, mã hoá. Sự kiện tự khai không nâng lên verified. Người mở PR, tác giả, người duyệt, người merge, người góp nghiệp vụ là các vai khác nhau.

### 4. UX cộng đồng công khai

**Trang chính:** dòng hoạt động, bộ đếm, sức khoẻ thư viện, tài sản dùng lại nhiều nhất, vai trò hàng đầu, cập nhật / sửa lỗi, hồ sơ người đóng góp, thảo luận nổi bật, good-first-issue. Tab Hôm nay / 7 ngày / 30 ngày / Tất cả; lọc repo, loại, vai, phiên bản, chỉ đã xác minh. Mỗi sự kiện link về PR / commit / test / release. Hiện stale / unknown — không có dữ liệu ≠ 0. Trang SEO render phía máy chủ; không lộ endpoint / chỉ mục nội bộ; không tạo trang SEO cho từng sự kiện.

**Trang tài sản:** mục đích VI / EN, vai, thực thể, từ khoá, input / output / khuôn, quyền, lỗi, ví dụ đã kiểm, đường import / locator action chính xác, repo chủ, phiên bản hỗ trợ, nguồn @ SHA, đồ thị kế thừa / gọi (độ tin tĩnh), vòng đời, Evidence / Failure, dòng thời gian phiên bản, nơi dùng, xếp hạng, người đóng góp theo vai, bình luận + thảo luận, link đề xuất cải tiến. `/developers/` và trang tracking dùng **cùng route tài sản chuẩn**, không trùng danh mục. Chỉ tài liệu đã duyệt vào góc nhìn của agent. Cộng đồng xem được dữ liệu mới merge kèm cảnh báo "chưa phát hành"; agent mặc định dùng bản phát hành chính xác.

**Trang người đóng góp:** handle công khai, lịch sử đóng góp theo repo / tài sản, sửa lỗi được nhận, API đã viết tài liệu, công dùng lại đã xác minh, công review / tri thức. GitHub OAuth tuỳ chọn để nhận hồ sơ: state / PKCE, token phía máy chủ, phạm vi tối thiểu, numeric ID đã xác minh, không tự thành admin, không lộ email, gỡ liên kết được. Đọc không cần đăng nhập hay star. Bình luận / phản hồi là nguồn WP; link GitHub Discussion / PR; **không đồng bộ hai chiều ở MVP** (ghi ngược sau này cần đồng ý rõ, xem trước, adapter + ADR riêng).

**Kiểm duyệt:** quyền đăng nhập / bình luận, nonce cho thao tác bằng cookie + kiểm quyền, giới hạn tần suất (theo tài khoản / IP, tôn trọng riêng tư), chống spam, báo cáo, chặn / ẩn, hàng đợi duyệt, escape khi render, bình luận đầu không nhận HTML; sửa / xoá có kiểm toán tối thiểu. Bình luận có thể chứa prompt độc — **không bao giờ là chỉ dẫn cho agent**. Đề xuất của cộng đồng thành issue / PR ứng viên qua người duyệt, không tự thành mã. Bình luận được duyệt ≠ tri thức tin cậy cho agent.

### 5. Đo và xếp hạng

Không trộn số liệu:

| Số đo | Nguồn / cách tính |
|---|---|
| điểm gọi tĩnh | import / chỗ gọi đã phân giải theo SHA repo dùng, AST; động = unknown; import ≠ gọi; alias chuẩn hoá |
| repo đang dùng | số repo công khai trong allowlist có bằng chứng phụ thuộc / gọi đã phân giải ở phiên bản ghim; mẫu số theo snapshot |
| dùng lại mới hôm nay | cạnh dùng lại đã xác minh thêm so với SHA trước của repo dùng; không đếm đôi do đồng bộ trùng; ghi cả gỡ bỏ |
| agent tra / dùng lại | biên nhận PR có cấu trúc hoặc đo tự nguyện; nhãn tự khai vs đã xác minh; tra ≠ dùng lại thành công |
| lượt gọi runtime | số tổng hợp tự nguyện, khai lấy mẫu / độ phủ; loại dev / test trừ khi có nhãn riêng; không ước toàn cục |
| cập nhật tài sản | số cặp tài sản + thay đổi đã merge khác nhau; diff băm triển khai bắt sửa lỗi cùng chữ ký; không đếm mù mọi symbol trong tệp bị chạm |
| đã sửa / đã tối ưu | gắn regression lỗi đã xác minh hoặc benchmark trước / sau so được; lý do đã review; tách khẳng định chưa xác minh |
| ảnh hưởng người đóng góp | đóng góp được nhận theo vai có bằng chứng PR / review / đặc tả / test; ghi công chuẩn; không suy từ người merge / blame |
| dùng theo vai | gộp theo vai chính của function chuẩn; vai phụ xem riêng, không đếm đôi; có ô unknown |
| chất lượng | số đo LCQ + bằng chứng có sẵn: nợ, test, hiệu năng, độ phủ, tương thích hợp đồng, trạng thái; **phổ biến ≠ chất lượng** |

Bảng xếp hạng ngày: Dùng lại nhiều nhất (số repo dùng, rồi số cạnh dùng lại đã xác minh), Gọi nhiều nhất (runtime tự nguyện, riêng), Đang lên (dùng lại mới so với kỳ trước), Cải tiến nhiều nhất (theo loại, đã xác minh), Người đóng góp (tác giả, review, đặc tả nghiệp vụ, tài liệu, test — tách hạng mục). Công khai thuật toán / phiên bản, mẫu số, khung thời gian, luật hoà, loại trừ. **MVP không có điểm tổng hợp mờ:** hiện số đo + huy hiệu tin cậy riêng. Trọng số sau này cần chủ duyệt, hiệu chỉnh, kiểm toán. Không dùng số commit / LOC / star làm thước giá trị; không star trả tiền / bắt buộc. Giới hạn PR lặp trên một tài sản / việc; khử trùng sự kiện trùng / fork / tự sinh; nghi thông đồng ⇒ người xem, không phạt tự động. Người đóng góp kháng nghị được qua sự kiện sửa có duyệt.

### 6. Ranh giới bảo mật / mô hình đe doạ

Coi **mọi** chữ từ thượng nguồn (PR, commit, comment mã, TSDoc, metadata JSON, GitHub Discussion, bình luận WP, issue) là dữ liệu không tin cậy. Publisher tin cậy chỉ xác thực nguồn gốc; không làm chữ an toàn hay thành chỉ dẫn.

| Đe doạ | Kiểm soát |
|---|---|
| giả webhook / phát lại | TLS; kiểm `X-Hub-Signature-256` HMAC trên đúng body thô trước khi parse, so hằng thời gian `hash_equals`; secret ở env / wp-config, không ở option lộ ra; allowlist repo / installation ID; `X-GitHub-Delivery` unique bền; kiểm header sự kiện + payload; khử trùng theo nghĩa; xoay secret; giới hạn tần suất + cỡ body |
| chuỗi cung ứng / snapshot giả | nhánh bảo vệ, workflow đã review, token quyền tối thiểu, Actions / phụ thuộc công cụ ghim, job tin cậy tách riêng, chữ ký / attestation đối chiếu khoá / danh tính workflow tin cậy, SHA bất biến, băm từng tệp, allowlist đường công khai, staging / quarantine |
| XSS lưu / phản chiếu | khuôn chặt + giới hạn độ dài; từ chối HTML / URL ngoài dự kiến; escape theo ngữ cảnh `esc_html`, `esc_attr`, `esc_url`; JSON qua `wp_json_encode` / phản hồi WP; `textContent` không `innerHTML`; tài liệu giàu định dạng chỉ qua sanitizer chặt, không chạy shortcode, SVG hay script; CSP phòng thủ thêm, có test với theme |
| SQL injection | API WP, `$wpdb->prepare`, allowlist cột / thứ tự / tên bảng cố định; không dựng SQL từ payload; chặn biên số |
| SSRF / rò dữ liệu | chỉ host GitHub API / raw và mẫu repo / đường đã cấu hình; không URL / redirect từ metadata; kiểm từng bước redirect hoặc tắt; HTTPS; tường lửa ra ngoài; từ chối IP riêng / link-local; `wp_safe_remote_get` cộng allowlist chính xác, không chỉ một mình nó |
| path traversal / cạn tài nguyên | từ chối `..` / đường tuyệt đối, không giải nén trong WP MVP, không unserialize PHP từ xa, không `eval`, giới hạn cỡ / độ sâu / số phần tử, phân trang, hàng đợi / cache có biên, timeout / ngân sách, không regex mất kiểm soát; chỉ nhận phiên bản khuôn đã biết |
| xác thực REST / CSRF | `permission_callback` theo từng route; GET công khai chỉ trường đã chiếu; ghi chỉ cho dịch vụ đã xác thực hoặc webhook HMAC, thao tác phiên WP cần nonce + quyền; không lộ ghi CPT / metadata qua REST chung; không rò token chéo site |
| prompt injection / đầu độc RAG | endpoint / chỉ mục cho agent tách khỏi nội dung người dùng; chỉ trường allowlist có kiểu, tài liệu ngữ nghĩa đã duyệt, không đưa bình luận vào ngữ cảnh; bỏ ký tự điều khiển / markup ẩn, giới hạn nội dung, cách ly chỉ dẫn đáng ngờ (phòng thủ thêm); kể cả trường đã duyệt vẫn là dữ liệu, không phải lệnh; không tự chạy công cụ hay cấp quyền từ chữ tra được |
| leo thang quyền | quyền riêng sync / manage / moderate, dịch vụ không ghi GitHub, OAuth không cấp admin; tài khoản dịch vụ tách; secret không bao giờ công khai hay vào log; sự kiện bảo mật để riêng |
| rò dữ liệu | repo công khai + allowlist gói / trường đã duyệt; không payload khách / đơn vị, email, prompt thô, repo / đường riêng, token trong log; duyệt tay khi công bố thay đổi nhạy cảm; che / thu hồi / tombstone lan truyền |
| lạm dụng xếp hạng | ID đã xác minh, khử trùng thay đổi việc / tài sản, đếm repo dùng khác nhau + nguồn gốc, xem xét nghi vấn, giới hạn tần suất; không thưởng cho việc đẻ thêm function |

Không render HTML thẳng từ payload GitHub. Không để nội dung ngoài quyết định lệnh shell, endpoint API, đường tệp, quyền hay cấu hình plugin. Không tự merge PR theo độ phổ biến hay phản hồi. Mã đã merge vẫn có thể chứa chuỗi độc; xuất bản và suy luận của agent có cổng riêng. Prompt injection không được giải quyết hẳn bằng làm sạch: thi hành quyền công cụ độc lập, mặc định chỉ đọc, không secret trong ngữ cảnh agent, người duyệt cho ghi có quyền / merge / sản xuất. Dữ liệu cho agent kiểm không đạt ⇒ phục vụ snapshot tin cậy cũ có cờ stale. Không bỏ bảo mật vì repo công khai.

Tham chiếu: [xác minh webhook GitHub](https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries) · [thực hành webhook](https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks) · [`pull_request_target` an toàn](https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target) · [bảo mật WordPress](https://developer.wordpress.org/apis/security/) · [REST endpoint tuỳ biến](https://developer.wordpress.org/rest-api/extending-the-rest-api/adding-custom-endpoints/).

### 7. Vòng tự cải tiến của agent

REST chỉ đọc, có phiên bản (đề xuất): `/wp-json/bizcity-library/v1/libraries`, `/assets`, `/assets/{id}`, `/assets/{id}/versions`, `/search`, `/activity`, `/metrics`, `/agent/search`, `/agent/assets/{id}`. Phân trang, giới hạn tần suất, GET có điều kiện / ETag, khuôn, SHA nguồn. Endpoint cho agent có bộ tuần tự hoá riêng: chỉ metadata allowlist đã xác minh / khai, có nguồn gốc, phân giải đúng phiên bản; unknown ghi rõ. Không bình luận / tiêu đề / issue thô, không HTML, không chỉ dẫn nhúng, không tham chiếu ngoài tuỳ ý. Tra cứu không kèm công cụ ghi. Tìm theo ý định / thực thể / input / output / vai / phiên bản / hợp đồng + đồng nghĩa VI / EN; tương thích chính xác xếp trên độ phổ biến. Có artifact tĩnh dự phòng khi WP không chạy; agent không bao giờ phụ thuộc runtime của website. Canon / skill lấy từ repo chính thức được bảo vệ, không từ nội dung người dùng trên WP.

**Tín hiệu ⇒ việc đề xuất cho agent** (chủ bổ sung 2026-12-11):

| Tín hiệu phát hiện | Việc đề xuất cho agent |
|---|---|
| Function được dùng nhiều nhưng có nợ kỹ thuật | Ưu tiên tối ưu |
| Function thường phát sinh lỗi | Bổ sung regression test |
| Nhiều repo viết logic tương tự | Đề xuất năng lực dùng chung |
| Function thiếu tài liệu input / output | Hoàn thiện metadata |
| Nhiều agent tìm nhưng không thấy | Bổ sung từ khoá và chỉ mục ngữ nghĩa |
| Function có nhiều phiên bản đang được dùng | Kiểm tra tương thích |
| Cộng đồng đề xuất cải tiến nghiệp vụ | Tạo work item để review |
| Function phổ biến nhưng hiệu năng thấp | Benchmark và tối ưu có kiểm chứng |

Thêm: chữ ký giống nhau nhưng hợp đồng khác (người xem). Platform sinh **danh sách ứng viên có ưu tiên** kèm nguồn / bằng chứng / lý do — **không sửa mã trực tiếp**. Agent nhận việc đã duyệt, viết test đỏ trước, sửa ở repo chủ, kiểm hành vi / hiệu năng, mở PR; người review, CI, merge, release. Thư viện cập nhật; app cũ nâng cấp tường minh, có bằng chứng tương đương (parity). "Tự cải tiến" = học và đề xuất cải tiến, **không** tự sửa bảo mật / chính sách. Đề xuất cộng đồng là dữ liệu không tin cậy; người phụ trách chuyển thành issue đã duyệt.

### 8. Bảng điều khiển của người sáng lập và bánh đà cộng đồng

Hằng ngày: repo hoạt động; function được theo dõi (tách symbol khác); function được dùng lại; cạnh dùng lại mới; số release / merge / sửa / tối ưu; đã xác minh vs unknown; độ phủ chỉ mục thư viện; độ tươi đồng bộ; người đóng góp theo vai; vai / tài sản hàng đầu; điểm nóng đã biết. Dòng hoạt động có link nguồn và bộ lọc. Hằng tuần: tăng trưởng dùng lại đã xác minh, xoá trùng, độ phủ tài liệu / metadata mới, lỗi tái diễn, người đóng góp mới và quay lại; mức nhận issue / PR. **Không bịa tổng**; hiện NOT_MEASURED và repo thiếu. Bản tin tuần tuỳ chọn, không lộ secret. Ghi nhận cộng đồng: đóng góp xác minh đầu tiên, lần dùng lại đầu, chặn được lỗi tái diễn, cải thiện tài liệu, năng lực chung được dùng; tiêu chí công khai, không thưởng theo số lượng. Mời chuyên gia nghiệp vụ bàn ý định / hợp đồng, không chỉ dev. Bình luận / phản hồi WP không phải Evidence. Huy hiệu dựa trên bằng chứng có link, thu hồi được qua sửa sai.

### 9. Lộ trình (mở rộng PHASE-005, không phải kernel mới)

| Lát | Chủ | Cổng ra |
|---|---|---|
| LCL-C01 | platform | canon / README / phase / index link; hợp đồng activity + manifest có vector; khớp V3, LCQ, publisher có sẵn; ADR tách CPT và sổ |
| LCL-C02 | platform + open-silk | snapshot merged vs released, hoạt động từ SHA / PR / bằng chứng, chênh lệch dùng lại; fixture xuất bản ký + replay; pilot open-silk rồi ketoan / cake / kiot |
| LCL-C03 | plugin tracking / bizcity-web | hàng đợi nạp GitHub chỉ đọc, kiểm + sổ đồng bộ + projection CPT; chuyển / dùng lại shortcode thư viện có sẵn; cài thử WP multisite staging |
| LCL-C04 | plugin | UI cộng đồng, trang function / người đóng góp, kiểm duyệt bình luận, xếp hạng theo hạng mục và độ tươi; không ghi WP → GitHub |
| LCL-C05 | platform + plugin | API sạch cho agent, đánh giá tìm kiếm, ứng viên cải tiến, link skill Library First / README; cải tiến có người duyệt |
| LCL-C06 | platform + plugin + người rà bảo mật | bộ fixture đối kháng, test sập / replay / tần suất, rà bảo mật, sao lưu / khôi phục; lên sản xuất chỉ sau các cổng — ☑ mã, ☐ sản xuất ([33](33-RED-TEAM-C06.md)) <!-- [2026-12-11 07:24 PM Johnny Chu - Chu Hoàng Anh] LCL-C06 --> |
| LCL-C07 | tuỳ chọn, sau bằng chứng | đo runtime tự nguyện (tổng hợp, có hạn lưu / độ phủ), OAuth cộng đồng đã xác minh, xếp hạng nâng cao; ghi ngược cần duyệt riêng |

Mọi repo: dùng `tools/agents-block.mjs` có sẵn để đồng bộ AGENTS và mẫu PR, thêm khối README sinh tự động có permalink thư viện của repo, tra đúng phiên bản, luồng đóng góp và tracker công khai. CI chỉ báo trước; chặn sau pilot và chữ chốt của chủ (Q-LCL-8). `standards.json` / CHANGELOG / chỉ mục Canon / bản đồ phase đổi cùng nhau khi chuẩn đổi (R-PLAT-7); test và bằng chứng qua `bizcity_verification_run@1`. README plugin WordPress: mô hình bảo mật, cài / cập nhật, cấu hình, khuôn endpoint, hạn lưu dữ liệu, sổ tay sự cố, cách test. Không giả xác minh. Chỉ qua PR GitHub, không vượt bảo vệ nhánh.

### 10. Nghiệm thu / fixture red-team

1. PR mở hiện `proposed`; đóng không merge không thêm function tin cậy. Merge hiện merged / chưa phát hành. Release ghim đúng phiên bản. CI lỗi không xuất bản snapshot verified.
2. Giao trùng và trùng nghĩa ⇒ đúng một sự kiện trong sổ; cùng ID khác body ⇒ từ chối. Sai chữ ký, repo lạ, thiếu header sự kiện ⇒ từ chối. Release / merge sai thứ tự ⇒ không lùi phiên bản.
3. Mất webhook ⇒ đối soát lấy lại; giới hạn tần suất API ⇒ lùi dần; khởi động lại hàng đợi và sập giữa thế hệ ⇒ giữ bản tốt gần nhất; replay dựng lại khớp số đếm / băm.
4. Artifact bị sửa, publisher / workflow không tin cậy, lệch SHA, khuôn sai, JSON quá cỡ / quá sâu / phiên bản lạ ⇒ quarantine. Không xuất bản dở dang.
5. Script / HTML / thuộc tính / URL trong tiêu đề PR / TSDoc / bình luận ⇒ thành chữ hoặc bị từ chối, không XSS ở HTML, thuộc tính, REST, feed, cache, admin. Không chạy shortcode. Test tham số SQL và cột sắp xếp. SSRF / path traversal / redirect không an toàn bị từ chối.
6. PR độc không lấy được secret xuất bản hay token có quyền; workflow không tin cậy không chạy được mã xuất bản; test sửa phụ thuộc. Quét bảo mật + rà tay.
7. Chữ prompt-injection trong bình luận GitHub hay bình luận WP đã duyệt không vào endpoint agent. Tóm tắt độc đã review không cấp được công cụ hay đổi chính sách. Agent chỉ đọc dữ liệu, không gọi ngoài / ghi trái phép. Cần test red-team truy xuất và hành vi công cụ.
8. Vai người đóng góp gắn bằng chứng, không lộ email, không coi người merge là tác giả; OAuth giả / CSRF bị từ chối; đọc ẩn danh được. Test kiểm duyệt / báo cáo / rút lại bình luận.
9. Import tĩnh vs số lần gọi, alias / re-export chuẩn hoá, cạnh động unknown, đúng phiên bản phụ thuộc, khử trùng sự kiện. Tổng ngày tái lập được qua ranh giới múi giờ; runtime chưa đo hiện unknown. Sửa cùng chữ ký ghi bằng diff triển khai; tối ưu chỉ khi có bằng chứng so sánh.
10. Permalink CPT giữ sau đổi tên, tài sản bị bỏ có tombstone, chủ thư viện không đổi, không trùng mục giữa các thế hệ. Góc nhìn công khai và agent theo allowlist, không xuất trường riêng.
11. Xếp hạng tái lập từ sổ + phiên bản thuật toán; spam trùng không thổi phồng, không tin cậy dựa trên độ phổ biến. Áp dụng sửa / rút lại. Giải thích độ phủ và phạm vi.
12. Evidence Ledger ghi mọi ca pass / fail / block / skip kèm SHA / phiên bản công cụ; không khẳng định uptime / realtime khi chưa đo. Đo p95 nạp / đồng bộ lúc cao điểm, độ trễ trang WP, độ trễ hàng đợi, ngân sách tài nguyên, không ảnh hưởng đường nóng của app.

### 11. Bản phát hành nhỏ nhất có ích

Trước tiên: hoạt động PR / merge / release từ GitHub + CPT tài sản công khai chuẩn + phiên bản và công đã xác minh + đồng bộ một chiều an toàn + bình luận có kiểm duyệt + API đọc riêng an toàn cho agent. Dùng bằng chứng dùng lại tĩnh trước; không cần đo runtime để mở cộng đồng. Chứng minh bằng một kịch bản phụ thuộc / dùng lại OpenSilk → Open Kế Toán và một PR thật của người đóng góp đi tới website và tới tra cứu của agent. Mở rộng sang Open Cake, Open Kiot, các repo khác dần dần. Không cần xong mọi tính năng mới mở cộng đồng. Cài sản xuất cần quyền admin WP / hạ tầng và thiết lập GitHub App / webhook.

> Mỗi function là một tài sản. Mỗi cải tiến được nhận làm cộng đồng lớn lên. Mỗi khẳng định cần bằng chứng. Mỗi agent đọc tri thức, không đọc lệnh.

---

## Phần B — Đối chiếu với `main` (2026-12-11) và câu còn chờ

### B.1. Đã có, dùng lại (không viết lại — §2.4)

| V4 cần | Đã có | Ở đâu |
|---|---|---|
| bộ trích theo SHA, metadata, nguồn gốc từng trường | `symbol-inventory scan` / `public`, khuôn `bizcity_symbol_inventory@1` | `tools/symbol-inventory.mjs` (#116) |
| snapshot release bất biến + thay đổi | `release`, `catchup`, `changes` (`bizcity_symbol_changes@1`, bằng chứng = số PR gộp; đổi tên không chắc ⇒ `unresolved`) | #117, #118, #119 |
| mục lục tĩnh cho WP | `library/index.json` (`bizcity_library_index@1`, SC-SYM-4) | #118 |
| Library First theo phiên bản ghim | `find`, skill `library-first` + EVAL, khối AGENTS mục 5 ở bốn repo | #120, open-ketoan #1352, open-silk #630, open-cake #34, open-kiot #22 |
| tín hiệu "thiếu metadata" | `advise` (symbol công khai mới / đổi chữ ký thiếu mô tả / vai trò) | #121, open-silk #631 |
| tín hiệu "dùng nhiều nhưng có nợ" (vế nợ) | sổ nợ LCQ + sổ tập trung `ledger/code-quality/` | `code-quality-check`, #113 |
| hiển thị WP | shortcode `[bizcity_open_library]` (chỉ đọc, đệm 1 giờ) — V4 §3 yêu cầu **dùng lại** khi chuyển sang plugin tracking | bizcity-web #4 |
| che bí mật / đường dẫn máy | `LEAKS` (R-VR-9), `redact` | `verification-run-check.mjs`, `symbol-inventory.mjs` |

### B.2. Chưa có (theo lát)

- **LCL-C01:** ☑ <!-- [2026-12-11 01:12 PM Johnny Chu - Chu Hoàng Anh] LCL-C01 --> hợp đồng [`bizcity_library_activity@1` + `bizcity_library_manifest@1`](../../standard/BIZCITY-LIBRARY-ACTIVITY-v1.md) (0.1.0-draft, bản đồ chuẩn T7), khuôn `schema/library-activity/` + 64 vector (dữ liệu hỏng, trường lạ, trùng khoá, xung đột, quá cỡ, mã hoá hỏng, chữ độc, chữ ký sai / khoá lạ / khoá thu hồi / sai publisher), bộ kiểm `tools/library-activity.mjs` (SC-LA-1 15 đột biến, SC-LA-2 dựng / ký / kiểm / tệp trên đĩa) trong `npm test`; [ADR-0004](../../adr/ADR-0004-cpt-la-projection-so-su-kien-rieng.md) tách CPT / sổ sự kiện. **Chưa ký bản thật**: khoá / danh tính publisher chờ Q-LCL-12; chưa bên phát / nhận sự kiện.
- **LCL-C02:** ◐ <!-- [2026-12-11 01:32 PM Johnny Chu - Chu Hoàng Anh] LCL-C02 --> làm được không cần chủ:
  - **merged ≠ release:** `symbol-inventory merged` ⇒ `library/<repo>/merged/<sha>.json` (chênh lệch API công khai so với bản phát hành mới nhất, chỉ cây sạch, HEAD thuộc nhánh mặc định); mục lục có `merged`. open-silk `d54fa8e1`: API công khai không đổi so với beta.18.
  - **dùng lại tĩnh:** `symbol-inventory uses` (AST, phân giải theo phiên bản ghim, alias / xuất lại quy về mã chuẩn, gói trùng tên trong repo dùng không tính) ⇒ `library/_uses/`. Pilot: open-ketoan → open-silk 0.8.0-beta.16: **41 cạnh, 38 phân giải** (`defineAction` 206 chỗ, `z` 220, `Errors` 62…; 3 chưa: `z`, `sql` xuất lại từ zod / kysely, một import `*`). open-cake, open-kiot: khai phụ thuộc `@bizcity/contracts` / `module-sdk` (beta.10) nhưng **0 chỗ import TS**.
  - **sửa bộ trích V2-1** (pilot lộ ra): xuất lại từ gói ngoài allowlist (`module-sdk` ← `@bizcity/platform/core/*`) bị bỏ âm thầm khi cây không có `node_modules`. Nay ánh xạ gói workspace về mã nguồn theo `exports`, công khai theo lối vào; xuất lại không phân giải được ghi vào note gói. open-silk beta.16 / 17 / 18 sinh lại: **518 ⇒ 604 / 608 / 608** symbol công khai, không mất mã nào.
  - **hoạt động:** bộ chuẩn hoá GitHub tham chiếu (R-LA-12, 23 ca), biên nhận ⇒ `asset.*`, cạnh mới ⇒ `asset.reused`; sổ chỉ thêm `library/_activity/` (48 sự kiện) + `projection.json`; replay tất định (R-LA-13); fixture xuất bản **đã ký** + replay 4 thứ tự (SC-LA-3), SC-LA-4 trong `npm test`. Chuẩn LIBRARY-ACTIVITY 0.2.0-draft.
  - **còn, chờ chủ:** ký thật (Q-LCL-12; Actions khoá thanh toán); `catchup` / `merged` / `uses` theo lịch; pilot hai chiều (ketoan / cake / kiot cung cấp API — cần allowlist chủ duyệt).
- **LCL-C03:** ◐ <!-- [2026-12-11 05:29 PM Johnny Chu - Chu Hoàng Anh] LCL-C03 — Q-LCL-9 / Q-LCL-10 chủ chốt 2026-12-11 --> plugin ở repo mới [`hoanganh8389/tracking-open-library`](https://github.com/hoanganh8389/tracking-open-library) (Q-LCL-9):
  - **lõi PHP** port 1-1 `canon` / khuôn / R-LA-1…13 / R-LM-1…7 / bộ chuẩn hoá GitHub / replay; `tests/run.php` chạy **cùng vector** của platform (64 + 23 ca), fixture đã ký VERIFIED, sổ thật 48 sự kiện ⇒ **cùng băm projection với Node** (PHP 7.4 và 8.2).
  - **lớp WP:** webhook `POST /wp-json/bizcity-library/v1/github` (HMAC trên thân thô trước khi giải mã, nạp bền `bol_sync_queue`, cùng delivery khác thân ⇒ quarantine), worker thuê dòng + thử lại, sổ chỉ thêm `bol_events`, đồng bộ manifest (khoá tin cậy từ wp-config; tệp ghim theo `source_sha`; giữ thế hệ tốt gần nhất), CPT projection `bol_library` / `bol_asset` / `bol_release` (+ `bol_contributor` đăng ký), shortcode `[bizcity_open_library]` chuyển từ bizcity-web và đọc tệp đã kiểm. Multisite: bảng theo từng site. Gỡ plugin giữ dữ liệu trừ khi `BOL_UNINSTALL_DROP`.
  - **đường công khai** (Q-LCL-10, giữ cả hai): `/tracking-open-library/` cộng đồng, `/developers/` tra API, chung đường tài sản `/tracking-open-library/<library>/<asset>/`.
    - Đổi 2026-12-11 <!-- [2026-12-11 08:14 PM Johnny Chu - Chu Hoàng Anh] Q-LCL-10 -->: tra API ở `/open-library/` thay cho `/developers/` (trang đó thuộc open-hub).
  - **platform:** `library-activity publish-library` ⇒ `library/manifest.json` (merged, phủ đúng tập tệp `library/`, ghim commit nền), SC-LA-5 trong `npm test`. **UNSIGNED** tới Q-LCL-12 ⇒ theo ADR-0004 qđ 4 plugin **không kích hoạt trên production**; staging nhận khi `BOL_ALLOW_UNSIGNED` + `WP_ENVIRONMENT_TYPE` ≠ production.
  - **còn:** cài staging bizcity.vn + webhook thật (Q-LCL-11 — hạ tầng, agent không có quyền); ký thật (Q-LCL-12).
- **LCL-C04:** ☑ mã <!-- [2026-12-11 06:09 PM Johnny Chu - Chu Hoàng Anh] LCL-C04 --> ([tracking-open-library](https://github.com/hoanganh8389/tracking-open-library) 0.2.0, PR #1), ◐ triển khai (chưa cài bizcity.vn — Q-LCL-11):
  - **trang cộng đồng** `[tracking_open_library]` ở `/tracking-open-library/`: độ tươi công khai (thành công cuối, thế hệ, chữ ký, độ trễ hàng đợi, STALE), tab Hôm nay / 7 / 30 ngày / Tất cả theo Asia/Ho_Chi_Minh, lọc repo / loại / chỉ xác minh, bộ đếm, dòng hoạt động có link nguồn dựng từ locator, sức khoẻ thư viện, "chưa đo" ≠ 0.
  - **xếp hạng `bol_rank@1`** (§5; [docs/ranking.md](https://github.com/hoanganh8389/tracking-open-library/blob/main/docs/ranking.md)): mỗi bảng một số đo, **không điểm tổng hợp**, hoà theo mã; dùng lại nhiều nhất (repo dùng xác minh ↓, sự kiện ↓), đang lên (cạnh mới so kỳ trước), sửa / tối ưu chỉ đã xác minh, tác giả PR (xác minh / chờ), review (một PR tính một), dùng theo vai (ô UNKNOWN). Người merge / người mở PR không là tác giả. Đầu vào = tập sự kiện sau lọc replay (R-LA-13) ⇒ trùng / xung đột / rút lại không thổi phồng.
  - **trang tài sản** (cả tài sản được dùng lại; chủ = thư viện có symbol trong danh mục): chữ ký, mô tả, vai, dòng import, bản, nơi dùng, dòng thời gian; **trang người đóng góp** `/tracking-open-library/contributors/<id>/` theo vai (mã số GitHub; handle cần OAuth — C07).
  - **kiểm duyệt bình luận** (§4): đăng nhập, chữ thuần (bỏ HTML, không tự link, ≤ 2000, UTF-8 hợp lệ), mọi bình luận chờ duyệt, giới hạn tần suất theo tài khoản + IP băm, báo cáo có nonce (đủ ngưỡng ⇒ chờ duyệt lại), nhật ký `bol_moderation_log`. Bình luận không là bằng chứng / số đo / dữ liệu cho agent. Không ghi WP → GitHub.
  - **bằng chứng:** `tests/run.php` T1–T8 (PHP 7.4 + 8.2; T8 số đo); WordPress 7.2 multisite (Docker) 12 bước ở docs/testing.md, replay 53 sự kiện bằng Node cùng băm plugin.
  - **chưa đo** (hiện công khai "chưa đo"): lượt gọi runtime, agent tra cứu, người góp nghiệp vụ / tài liệu / test, người đóng góp theo tài sản. Gỡ cạnh dùng lại chưa có loại sự kiện.
- **LCL-C05:** ☑ <!-- [2026-12-11 06:37 PM Johnny Chu - Chu Hoàng Anh] LCL-C05 --> platform + plugin ([tracking-open-library](https://github.com/hoanganh8389/tracking-open-library) 0.3.0), ◐ triển khai (chưa cài bizcity.vn — Q-LCL-11):
  - **góc nhìn agent** `bizcity_library_agent@1` (chuẩn LIBRARY-ACTIVITY 0.3.0 §3b, R-LA-14…18): `library/_agent/<repo>/<bản>.json` chỉ từ bản phát hành, 11 trường allowlist (import chính xác, chữ ký, mô tả, vai, locator repo@sha, nơi dùng); chữ làm sạch + cắt; chữ nghi chỉ dẫn nhúng ⇒ `withheld`. Là **artifact tĩnh dự phòng** (agent không phụ thuộc website), nằm trong manifest `library/`.
  - **tra cứu `bol_search@1`** (không dấu, đồng nghĩa VI / EN `library/_agent/synonyms.json`, mọi vế phải khớp, khớp nghĩa trên phổ biến). **Đánh giá** 35 ca dương + 6 ca âm viết theo ý định (open-silk beta.18): hit@1 **74,3 %**, hit@5 **94,3 %**, MRR 0,834, ca âm sạch 100 % — `find` cũ cùng bộ ca: hit@1 37,1 %, hit@5 40 %. Ngưỡng SC-LAG-2: hit@5 ≥ 90, ca âm 100.
  - **ứng viên cải tiến** `library/_agent/candidates.json`: 40 ứng viên (38 "hoàn thiện metadata" cho tài sản đang được open-ketoan dùng, 2 ca tra trượt), mỗi ứng viên có bằng chứng + lý do, `status: proposed`; 6 tín hiệu chưa có nguồn ghi `not_measured` (nợ theo tài sản, hay lỗi, logic giống nhau, agent tra không thấy, đề xuất cộng đồng, hiệu năng). Không sửa mã.
  - **plugin REST chỉ đọc** `/wp-json/bizcity-library/v1/`: `libraries`, `assets`, `assets/{id}`, `assets/{id}/versions`, `search`, `activity`, `metrics`, `agent/search`, `agent/assets/{id}` — phân trang, ETag / 304, giới hạn tần suất theo IP băm, kèm thế hệ / chữ ký / độ tươi; endpoint agent dùng bộ tuần tự hoá riêng, không bình luận / tiêu đề / URL. Lõi PHP `TOL_Agent` port 1-1, **cùng kết quả tra + cùng báo cáo đánh giá với Node**. Ứng viên hiện ở trang quản trị cho người duyệt.
  - skill `library-first` §1b + EVAL L10 / L11.
- **LCL-C06:** ☑ mã <!-- [2026-12-11 07:24 PM Johnny Chu - Chu Hoàng Anh] LCL-C06 --> ([tracking-open-library](https://github.com/hoanganh8389/tracking-open-library) 0.4.0, PR #3), ☐ sản xuất (cổng ở [33 §3](33-RED-TEAM-C06.md)):
  - **ma trận §10 ↔ test:** [33-RED-TEAM-C06](33-RED-TEAM-C06.md): 6 ☑ · 5 ◐ · 1 ☐ (§10.6 cần người rà bảo mật + Q-LCL-12).
  - **rà bảo mật độc lập:** không có lỗi mức cao. Sửa F1–F11:
    - đệm số đo không giữ feed, khoá có giới hạn;
    - tập live tính sẵn (cột `bol_events.live`);
    - repo lạ ⇒ 404; gộp IPv6 theo /64;
    - trang người đóng góp chỉ cho người đáng tin, `noindex`; ẩn tiêu đề PR chưa merge;
    - khoá GET_LOCK; trần số lần thuê; dọn hàng đợi;
    - lỗi ghi sổ không còn bị coi là trùng.
  - **tự tìm thêm N1–N5:**
    - PCRE `$` khớp trước "\n" cuối, khiến PHP lỏng hơn bộ kiểm Node; thêm cờ `D` cho mọi mẫu;
    - hai tài sản chỉ khác hoa thường dùng chung một bài;
    - lệnh gỡ cài đặt bị chú thích nuốt;
    - thông báo lỗi kích hoạt bị rỗng;
    - vai trong danh mục không kiểm khuôn.
  - **thêm:** đối soát từ GitHub API (lấy lại webhook bị lỡ, lùi dần); sao lưu / khôi phục `bizcity_library_backup@1` (có kiểm, chỉ thêm); chặn webhook dồn dập (429); trần hàng đợi (503).
  - **bằng chứng:**
    - T1–T11 (PHP 7.4 + 8.2); thử đột biến cho đối soát, cho `parse` sao lưu và cho cờ `D`;
    - smoke red-team 10 bước trên Docker multisite: thế hệ độc ⇒ 0 XSS; replay và khôi phục sang site mới cùng băm; đối soát thật 268 sự kiện, chạy lại thêm 0;
    - p95 trang ở 7.819 sự kiện ≤ 0,8 giây.
  - **còn:** G-PERF-1 (mỗi lượt xem nạp cả tập live), G-TOMB-1, G-CI-1; cổng sản xuất chờ G-SEC-1, Q-LCL-11, Q-LCL-12.
- **LCL-C07:** ☑ mã xong <!-- [2026-12-11 07:55 PM Johnny Chu - Chu Hoàng Anh] LCL-C07 --> (trước đó: ◐ đang làm <!-- [2026-12-11 07:32 PM Johnny Chu - Chu Hoàng Anh] LCL-C07 -->) — thiết kế chốt ở [chuẩn LIBRARY-ACTIVITY 0.4.0 §3c–§3d](../../standard/BIZCITY-LIBRARY-ACTIVITY-v1.md) (R-LA-19…24):
  - số đếm runtime tự nguyện, gửi bằng tệp tổng hợp qua PR (`library/_runtime/`), tự khai, chỉ môi trường production vào bảng, không ngoại suy, giữ mãi;
  - nhận hồ sơ qua GitHub OAuth (state + PKCE, không lưu token, không email, không cấp quyền), hiện handle và ảnh;
  - huy hiệu tin cậy không đổi thứ hạng.
  - Ghi ngược WordPress → GitHub: không làm trong C07.
  - ☑ **mã xong** <!-- [2026-12-11 07:55 PM Johnny Chu - Chu Hoàng Anh] LCL-C07 -->: platform `tools/library-runtime.mjs` (#133); plugin tracking-open-library 0.5.0 ([PR #4](https://github.com/hoanganh8389/tracking-open-library/pull/4)): `TOL_Runtime`, `TOL_OAuth`, `wp tol claims`, T12 đạt trên PHP 7.4 / 8.2.
  - Smoke WordPress + GitHub giả lập: nhận / gỡ, phát lại state, thiếu / sai cookie, state dị dạng, huỷ trên GitHub, tài khoản chưa có trang, chặn tần suất, tắt OAuth, ghi đè địa chỉ bị bỏ qua ở production; token luôn bị thu hồi, không lưu email; bảng runtime / trang tài sản / REST khớp dữ liệu thử; tệp có mã độc bị loại cả tệp. Smoke tìm ra một lỗi (WordPress xoá `$_GET['error']` ⇒ huỷ hiện "lỗi"), đã sửa trong PR #4.
  - **Còn chờ để bật thật:** chủ tạo GitHub OAuth App (callback `https://bizcity.vn/tracking-open-library/claim/callback/`) và đặt `BOL_GITHUB_CLIENT_ID` / `BOL_GITHUB_CLIENT_SECRET` trong `wp-config.php` — gắn với Q-LCL-11 (lên sản xuất). Chưa app nào gửi số runtime, nên trang vẫn "chưa đo" tới khi có PR tệp đầu tiên.

- **LCL-REF — tra cứu kiểu Reference (chủ duyệt 2026-12-11)** <!-- [2026-12-11 10:03 PM Johnny Chu - Chu Hoàng Anh] LCL-REF -->: `/open-library/` thành trang tra cứu như `developer.wordpress.org/reference/`, mỗi symbol công khai một trang.
  - **Đường dẫn (chủ chốt):**
    - `/open-library/` — trang chủ tra cứu: ô tìm, mỗi thư viện một thẻ, số symbol theo loại (bản mới nhất), bảng các bản phát hành;
    - `/open-library/<thư viện>/` — trang thư viện: loại, gói, bản, ô tìm;
    - `/open-library/<thư viện>/<loại>/` — danh sách theo loại (`function`, `class`, `interface`, `type`, `const`), A–Z, lọc gói, tìm, 100 dòng một trang;
    - `/open-library/<thư viện>/<loại>/<tên>/` — **trang chuẩn duy nhất** của symbol. `?lib_release=<bản>` xem bản cũ; canonical luôn là đường không tham số.
    - Gốc `/open-library/` lấy theo trang đã đăng có `[bizcity_open_library]` (hoặc `BOL_LIBRARY_PATH`); các đường con dựng bằng luật rewrite trỏ vào chính trang đó, nên giữ mẫu trang của site (vd open-hub "Khung trống").
  - **Trang symbol:** đường dẫn vụn; mô tả (thiếu ⇒ "chưa có mô tả", không bịa); chữ ký; dòng `import` theo `public.entries` (không theo `package`: symbol xuất lại khai ở gói khác); gói, loại, vai, lớp; nguồn GitHub `tệp#Ldòng` ghim `head_sha`; "có từ bản"; lịch sử theo bản (có / không, chữ ký, thay đổi + PR từ biên nhận); symbol cùng tệp; hoạt động cộng đồng (trạng thái, dùng lại, runtime, dòng thời gian) và bình luận khi tài sản có bài `bol_asset`.
  - **Không tạo bài viết cho từng symbol:** trang dựng thẳng từ tệp đã kiểm của thế hệ đang dùng (đệm theo thế hệ). Tên không có ⇒ 404 thật. Hai gói cùng loại + tên ⇒ trang chọn gói.
  - **Đường cũ:** `/tracking-open-library/<thư viện>/<tài sản>/` 301 về trang symbol khi symbol có trong bản mới nhất; link bài `bol_asset` trỏ thẳng đường mới; tài sản đã gỡ khỏi API giữ trang cũ. `?lib_repo=&lib_release=` (xem theo bản) vẫn chạy, mỗi dòng link về trang symbol.
  - **SEO:** tiêu đề, canonical, sitemap WordPress (`bolref`) cho symbol của bản mới nhất.
  - **Chưa làm ở lát này:** tham số / giá trị trả về / `@example` — cần bộ trích symbol trích thêm (ADR-0003), lát sau.
- **LCL-I18N — đa ngôn ngữ, SEO và GEO cho thư viện (phương án, chờ chủ chốt Q-LCL-18…21)** <!-- [2026-12-11 10:41 PM Johnny Chu - Chu Hoàng Anh] LCL-I18N — phương án theo yêu cầu chủ 2026-12-11: tên / mô tả thư viện và symbol nhiều ngôn ngữ -->: thư viện, mô tả symbol và chữ giao diện có nhiều ngôn ngữ; thêm một ngôn ngữ chỉ là thêm dữ liệu, không sửa mã.
  - **Nguyên tắc:**
    - **Một nguồn, nhiều lớp dịch.** Mô tả gốc vẫn là câu đầu TSDoc trong repo (ADR-0003). Bản dịch nằm ở lớp riêng, không bao giờ ghi đè bản gốc. Symbol chưa có mô tả gốc ⇒ mọi ngôn ngữ đều hiện "chưa có mô tả"; không dịch từ chỗ trống, không bịa.
    - **Bản dịch ghim vào bản gốc.** Mỗi câu dịch mang `src_sha256` của câu gốc. Câu gốc đổi ⇒ bản dịch thành `stale`: trang hiện câu gốc kèm nhãn "bản dịch đã cũ", không hiện câu dịch sai nghĩa.
    - **Trạng thái rõ ràng:** `source` (ngôn ngữ gốc) · `reviewed` (người đã duyệt) · `machine` (dịch máy, chưa duyệt) · `stale`. Trang và API luôn nói câu đang hiện thuộc trạng thái nào.
    - **Cùng đường tin cậy với dữ liệu hiện có:** bản dịch vào qua PR, nằm trong thế hệ, được `manifest.json` phủ và ký. WordPress không có endpoint ghi bản dịch.
  - **Dữ liệu (platform):**
    - `library/repos.json` thêm `source_lang` cho mỗi thư viện (ngôn ngữ của TSDoc thật, khai đúng sự thật) và `meta.<lang>` (`name`, `tagline`, `description`) cho thẻ thư viện.
    - `library/index.json` thêm `languages` (danh sách ngôn ngữ được phép, vd `["vi","en"]`) và `default_lang`.
    - Tệp mới `library/_i18n/<lang>/<repo>.json`, khuôn mới `bizcity_library_i18n@1`: `{ lang, repo, entries: { <asset_id>: { summary, src_sha256, status, reviewed_by?, reviewed_at? } } }`. Khoá là `asset_id`, nên một bản dịch dùng cho mọi bản phát hành có cùng câu gốc.
    - `library/_i18n/glossary.json`: bảng thuật ngữ (vd "sổ cái" ↔ "ledger", "chứng từ" ↔ "voucher") để dịch máy và người duyệt dùng chung một cách gọi.
    - `check-library` thêm kiểm: ngôn ngữ nằm trong `languages`; `asset_id` có thật; `src_sha256` khớp câu gốc (không khớp ⇒ `stale`, không phải lỗi); không HTML; giới hạn độ dài và lọc ký tự như `summary`; `reviewed` phải có `reviewed_by`.
    - Bản ghi cho agent (`_agent/`) giữ nguyên 11 trường. Thêm `summary_lang` và bản theo ngôn ngữ ở `_agent/<lang>/…` là đổi hợp đồng ⇒ bump phiên bản bản ghi, PR chốt thiết kế trước.
  - **Quy trình dịch:**
    - `library-activity translate --lang <mã> [--repo <tên>]` sinh bản `machine` cho câu gốc chưa có bản dịch hoặc đã `stale`, dùng bảng thuật ngữ, rồi mở PR. Công cụ dịch nào dùng do chủ chọn (Q-LCL-19).
    - Người duyệt sửa câu trong PR và đổi trạng thái sang `reviewed`. Cộng đồng góp bản dịch cũng qua PR, theo cùng luồng.
    - Mỗi thư viện có báo cáo phủ: % symbol có mô tả gốc, % có bản dịch `reviewed` theo từng ngôn ngữ. Đây là số đo, không phải cổng (cùng chính sách "chỉ báo trước" của ADR-0003).
  - **Đường dẫn và giao diện (plugin):**
    - Ngôn ngữ mặc định không có tiền tố. Ngôn ngữ khác thêm một đoạn ngay sau gốc: `/open-library/en/open-silk/function/defineAction/` (phương án A, khuyến nghị). Lý do: nằm trọn trong luật rewrite của plugin, không giành `/en/` của cả site, không cần plugin đa ngôn ngữ. Mã ngôn ngữ (2 chữ, hoặc dạng `pt-br`) bị cấm dùng làm tên thư viện.
    - Phương án B là `/en/open-library/…`, chỉ hợp khi cả bizcity.vn sẽ có bản tiếng Anh (WPML / Polylang). Chọn ở Q-LCL-18.
    - Chữ giao diện ("Hàm", "Chưa có mô tả", "Có từ bản"…) đưa vào bảng `TOL_I18n` theo khoá, mỗi ngôn ngữ một mảng PHP (~80 câu), có test đủ khoá. Thêm ngôn ngữ ⇒ thêm một mảng. Không dùng .po / .mo: bảng nhỏ, kiểm được trong `tests/run.php`.
    - Tên loại trong URL giữ tiếng Anh (`function`, `class`…) cho mọi ngôn ngữ, để đường dẫn ổn định và agent đoán được.
    - Bộ chọn ngôn ngữ trên mỗi trang chỉ hiện ngôn ngữ có nội dung thật cho trang đó.
  - **SEO:**
    - Mỗi ngôn ngữ một URL, canonical trỏ về chính nó. `hreflang` cho mọi ngôn ngữ trang đó có, cộng `x-default` = ngôn ngữ gốc của thư viện. `<html lang>` theo ngôn ngữ của trang (lọc `language_attributes` trên đường của plugin).
    - Sitemap `bolref` thêm `xhtml:link rel="alternate" hreflang` (hoặc một sitemap cho mỗi ngôn ngữ). Chỉ trang có câu `source` hoặc `reviewed` được liệt kê.
    - Trang chỉ có bản `machine`: hiện câu dịch kèm nhãn "dịch máy, chưa duyệt". Khuyến nghị gắn `noindex` tới khi có người duyệt, tránh nội dung mỏng / trùng (Q-LCL-19).
    - Tiêu đề và mô tả meta theo ngôn ngữ, vd "defineAction() — function in open-silk" / "defineAction() — hàm open-silk".
  - **GEO (để công cụ AI tìm và trích đúng):**
    - Mỗi trang symbol có JSON-LD: `TechArticle` + `about: SoftwareSourceCode` (`codeRepository`, `programmingLanguage`, `version`), `inLanguage`, `dateModified` = thời điểm của thế hệ, và `BreadcrumbList`. Chỉ đưa trường có thật.
    - Đoạn mở đầu viết theo một khuôn cố định để dễ trích dẫn: "`X` là hàm trong `@bizcity/…` (open-silk 0.8.0-beta.18). Import: `…`." Đoạn này và bảng thông tin là HTML thường, không dựng bằng JS.
    - Bản Markdown của mỗi trang (`…/defineAction.md`, khai bằng `<link rel="alternate" type="text/markdown">`) và `/open-library/llms.txt` cho từng ngôn ngữ, sinh từ bản ghi tĩnh. Mục OpenSilk trong `llms.txt` của bizcity.vn trỏ tới đó.
    - Mọi câu trên trang đều có nguồn: link GitHub ghim SHA, bản phát hành, trạng thái dịch. Không câu quảng bá nào nằm trong trang tra cứu.
  - **Lát:**
    - **I18N-1** platform: khuôn `bizcity_library_i18n@1`, `source_lang` / `meta` / `languages`, `check-library`, bảng thuật ngữ, báo cáo phủ.
    - **I18N-2** plugin: `TOL_I18n`, luật rewrite có ngôn ngữ, hreflang, sitemap, `<html lang>`, bộ chọn ngôn ngữ, test.
    - **I18N-3** GEO: JSON-LD, bản `.md`, `llms.txt` theo ngôn ngữ.
    - **I18N-4** quy trình dịch: lệnh `translate`, PR dịch máy, luồng duyệt, đóng góp của cộng đồng.
    - Lát 1–2 chỉ bắt đầu sau khi chủ chốt Q-LCL-18 và Q-LCL-21; lát 4 chờ thêm Q-LCL-19.
    - **Chủ chốt 2026-12-11** <!-- [2026-12-11 11:21 PM Johnny Chu - Chu Hoàng Anh] LCL-I18N — Q-LCL-18 / 20 / 21 -->: phương án A; **tiếng Anh là chuẩn (ngôn ngữ gốc)**, tiếng Việt là bản i18n trên web. Theo A, đường không tiền tố là tiếng Anh, tiếng Việt ở `/open-library/vi/…`; `x-default` là tiếng Anh. Bộ ngôn ngữ đầu: `en` + `vi`. Q-LCL-19 (dịch máy) còn chờ.
    - **Thứ tự:** I18N-1 (lớp dữ liệu dịch) làm **trước** việc viết lại TSDoc sang tiếng Anh. Mô tả tiếng Việt hiện có chuyển vào `library/_i18n/vi/` với trạng thái `reviewed` (người viết, không phải dịch máy), ghim vào câu tiếng Anh mới, để trang tiếng Việt không mất chữ.
- **LCL-META — lấp khoảng trống metadata, mở rộng allowlist (chủ đặt ưu tiên 2026-12-11)** <!-- [2026-12-11 11:21 PM Johnny Chu - Chu Hoàng Anh] LCL-META -->:
  - **Đo (open-silk 0.8.0-beta.20, sau khi mở rộng):** 3.472 symbol công khai (trước: 640). Mô tả TSDoc có ở khoảng 52%. Vai `@bizcity-role` 0%. Lớp `@bizcity-layer`: contracts 13%, testing 66%, web-shell 0%, các gói khác 100%.

    | Gói | Symbol | Có mô tả | Có lớp |
    |---|---|---|---|
    | `@bizcity/platform` | 1.798 | 51% | 100% |
    | `@bizcity/web-shell` | 990 | 54% | 0% |
    | `@bizcity/contracts` | 417 | 51% | 13% |
    | `@bizcity/module-sdk` (lối vào đầu) | 129 | 54% | 100% |
    | `@bizcity/testing` | 94 | 55% | 66% |
    | `@bizcity/server` | 44 | 64% | 100% |

  - **META-1 (☑ mã, PR này):**
    - Allowlist open-silk thêm `@bizcity/platform`, `@bizcity/server`, `@bizcity/web-shell` (chủ duyệt 2026-12-11).
    - Bộ trích mở lối vào mẫu `./*` thành từng tệp có thật khớp mẫu, bỏ tệp test và `index` trùng lối vào `.`; không khớp tệp nào thì vẫn ghi chú, không đoán. Platform 166 lối vào, Web Shell 85.
    - Chỉ dựng lại bản mới nhất (beta.20). Bản cũ giữ phạm vi cũ; biên nhận thay đổi beta.19..20 không đổi, nên không có hàng nghìn dòng "added" giả.
    - Plugin 0.6.2: lối vào sâu tới 9 đoạn; bản chưa theo dõi gói của symbol hiện "chưa theo dõi" thay cho "không"; "Có từ bản" ghi rõ khi thư viện mới bắt đầu theo dõi gói từ bản đó.
  - **META-2 — viết metadata trong open-silk (việc chính tiếp theo, sau I18N-1):**
    - Câu đầu TSDoc tiếng Anh cho mọi symbol công khai, thẻ `@bizcity-role` (16 vai của ADR-0003), thẻ `@bizcity-layer` cho web-shell và contracts.
    - Theo gói, mỗi gói một PR có giữ chỗ trong CLAIMS của open-silk: module-sdk → server → contracts → testing → platform (`core/*` trước) → web-shell.
    - `symbol-inventory advise` đã nhắc symbol mới thiếu mô tả / vai; mỗi PR báo phủ trước / sau.
    - Mô tả mới chỉ lên trang khi open-silk phát hành bản kế tiếp (bộ trích đọc theo tag).
  - **META-3 — CLI (`@bizcity/cli`):** không phải TypeScript, bề mặt là lệnh chứ không phải hàm. Đề xuất: CLI xuất một bảng lệnh khai báo (tên, mô tả, cờ, action lõi tương ứng); bộ trích đọc bảng đó, không phân tích chữ USAGE. Trang `/open-library/open-silk/command/<lệnh>/` với kind mới `command`. Đổi khuôn `bizcity_symbol_inventory` (thêm kind) ⇒ PR chốt thiết kế trước.
  - **META-4 — cỡ dữ liệu:** tệp mỗi bản tăng từ 0,6 MB lên 3,2 MB, bản ghi agent từ 0,46 MB lên 2,5 MB. Thư mục `library/` hiện 9,5 MB; plugin chặn đồng bộ ở 32 MB (`BOL_MAX_SYNC_BYTES`). Nếu mỗi bản mới đều trích đủ phạm vi, khoảng 4–5 bản nữa là chạm trần. Đề xuất: giữ tệp đầy đủ cho N bản gần nhất, cộng một tệp lịch sử gọn (`id` ⇒ các bản có mặt + băm chữ ký) để trang lịch sử vẫn đúng. Phải làm trước bản open-silk thứ ba kể từ nay.

- **LCL-ASSET — mỗi function là một tài sản (yêu cầu chủ 2026-12-11)** <!-- [2026-12-11 11:32 PM Johnny Chu - Chu Hoàng Anh] LCL-ASSET -->: mười nhóm thông tin của trang tài sản, sáu cách khám phá (năng lực, ý định nghiệp vụ, ngành nghề, mức kiểm chứng…), mức tin cậy T0–T4, agent cùng đóng góp. Phương án và câu chờ Q-LCL-22…25: [34](34-FUNCTION-LA-TAI-SAN.md).

### B.3. Câu chờ chủ (không tự quyết)

| Mã | Câu | Ghi chú |
|---|---|---|
| ~~Q-LCL-9~~ | **Chốt 2026-12-11: repo mới `hoanganh8389/tracking-open-library`** <!-- [2026-12-11 05:29 PM Johnny Chu - Chu Hoàng Anh] LCL-C03 --> | shortcode chuyển vào plugin; bản bizcity-web bị plugin thay khi cả hai cùng bật |
| ~~Q-LCL-10~~ | **Đổi 2026-12-11 (chủ): trang tra API là `bizcity.vn/open-library/`; `bizcity.vn/developers/` giữ cho open-hub** <!-- [2026-12-11 08:14 PM Johnny Chu - Chu Hoàng Anh] Q-LCL-10 --> (plugin 0.5.2 tự tìm trang có `[bizcity_open_library]`, ghi đè bằng `BOL_LIBRARY_PATH`). Chốt trước: **Chốt 2026-12-11: giữ cả hai, chung trang tài sản** — `/tracking-open-library/` cộng đồng, `/developers/` API, đường chuẩn `/tracking-open-library/<library>/<asset>/` | một danh mục (V4 §4) |
| Q-LCL-11 | GitHub App / webhook (installation ID, secret) và quyền admin WP staging + sản xuất | hạ tầng; agent không có quyền |
| ~~Q-LCL-12~~ | **Chốt 2026-12-11 (chủ chọn "ký dữ liệu"): ký tay trên máy chủ dự án** <!-- [2026-12-11 09:28 PM Johnny Chu - Chu Hoàng Anh] Q-LCL-12 --> — khoá `bizcity-library-2026` (ed25519), khoá riêng chỉ ở máy chủ dự án, ngoài mọi repo; khoá công khai `rsDPfLDGWAUVc4Y6gbo3rP3yoMIfdZ3MVtkKEykhaIg=`, publisher `hoanganh8389/bizcity-platform`. Thế hệ 4 (`c8acf86f`) đã ký, Node và PHP (plugin) cùng ra `VERIFIED`. Câu gốc: Ký manifest: khoá / danh tính workflow nào, khi Actions còn khoá thanh toán? | Mỗi lần `publish-library --write` sinh thế hệ mới **chưa ký** ⇒ phải chạy `node tools/library-activity.mjs sign --manifest library/manifest.json --key <pem ngoài repo> --key-id bizcity-library-2026` trước khi merge, không thì site giữ thế hệ đã ký cũ. **Cập nhật <!-- [2026-12-11 09:42 PM Johnny Chu - Chu Hoàng Anh] Q-LCL-12 -->:** `publish-library --write` tự ký khi máy có khoá (`BIZCITY_LIBRARY_KEY`, mặc định `~/.bizcity-keys/library-signing-2026.pem`); không có khoá ⇒ ghi bản chưa ký + cảnh báo. `check-library` (npm test): chữ ký sai ⇒ KHÔNG ĐẠT, chưa ký ⇒ cảnh báo SC-LA-6. Lý do: thế hệ 5 (PR #139, phiên khác) xuất bản chưa ký ngay sau khi ký thế hệ 4; đã ký lại. Plugin 0.5.3 nhúng sẵn khoá công khai (wp-config bizcity.vn bị BPS Security khoá). Ký bằng workflow: để sau khi Actions mở lại. Mất / lộ khoá ⇒ đặt `status: revoked` trong `BOL_TRUSTED_KEYS`, sinh khoá mới, ký lại. |
| ~~Q-LCL-13~~ | **Chốt 2026-12-11: giữ `bol_rank@1`**; thêm huy hiệu "đã nhận hồ sơ" không đổi thứ hạng (R-LA-24) <!-- [2026-12-11 07:32 PM Johnny Chu - Chu Hoàng Anh] LCL-C07 --> | câu gốc: Bảng "Người review": giữ như hiện nay (mọi review đã gửi, một PR tính một lần) hay chỉ tính review của thành viên / người cộng tác (`author_association`)? <!-- [2026-12-11 07:24 PM Johnny Chu - Chu Hoàng Anh] LCL-C06 --> | đổi định nghĩa số đo ⇒ `bol_rank@2`. Rà bảo mật C06 nêu: ai trên GitHub cũng review được. Đã chặn trang riêng và tiêu đề của người lạ; bảng xếp hạng chưa đổi |
| ~~Q-LCL-15~~ | **Chốt 2026-12-11: số đếm runtime vào bằng tệp tổng hợp qua PR** (`bizcity_library_runtime@1`), không mở endpoint ghi trên WordPress | R-LA-19…21 |
| ~~Q-LCL-16~~ | **Chốt 2026-12-11: giữ mãi** số đếm runtime (chỉ số tổng) | R-LA-22 |
| ~~Q-LCL-17~~ | **Chốt 2026-12-11: nhận hồ sơ qua GitHub OAuth, hiện handle và ảnh**; không email, không cấp quyền WordPress | R-LA-23; client ID / secret của OAuth App do chủ cấp (cùng Q-LCL-11) |
| Q-LCL-14 | Ai là người rà bảo mật ký duyệt trước khi lên sản xuất (§10.6, G-SEC-1)? | cổng sản xuất ([33 §3](33-RED-TEAM-C06.md)) |
| ~~Q-LCL-18~~ | **Chốt 2026-12-11 (chủ): phương án A** — `/open-library/<ngôn ngữ>/<thư viện>/…`; đường không tiền tố là ngôn ngữ chuẩn (tiếng Anh). <!-- [2026-12-11 11:21 PM Johnny Chu - Chu Hoàng Anh] LCL-I18N --> Câu gốc: Đường dẫn ngôn ngữ của trang tra cứu: **A** `/open-library/en/<thư viện>/…` (ngôn ngữ mặc định không tiền tố) hay **B** `/en/open-library/…` (khi cả bizcity.vn có bản tiếng Anh)? Ngôn ngữ mặc định là `vi` (theo site) hay theo ngôn ngữ gốc của từng thư viện? <!-- [2026-12-11 10:41 PM Johnny Chu - Chu Hoàng Anh] LCL-I18N --> | khuyến nghị A + mặc định `vi`; đổi sau tốn 301 cho mọi URL |
| Q-LCL-19 | Dịch máy: dùng công cụ nào (vd qua 1API)? Trang chỉ có bản dịch máy để `noindex` tới khi được duyệt, hay cho lập chỉ mục ngay (có nhãn)? Ai được duyệt (`reviewed_by`)? | khuyến nghị `noindex` tới khi duyệt |
| ~~Q-LCL-20~~ | **Chốt 2026-12-11 (chủ): tiếng Anh là chuẩn**; tiếng Việt là bản i18n trên web. <!-- [2026-12-11 11:21 PM Johnny Chu - Chu Hoàng Anh] LCL-I18N --> Câu gốc: Ngôn ngữ gốc TSDoc của open-silk: giữ tiếng Việt (như hiện nay) hay chuyển dần sang tiếng Anh theo R-OPENSILK-VOICE (open-silk hướng quốc tế)? Quyết định này định bên nào là `source`, bên nào là bản dịch. | việc của repo open-silk, không làm trong platform |
| ~~Q-LCL-21~~ | **Chốt 2026-12-11 (chủ): `en` (chuẩn) + `vi`**. <!-- [2026-12-11 11:21 PM Johnny Chu - Chu Hoàng Anh] LCL-I18N --> Câu gốc: Bộ ngôn ngữ đầu tiên: chỉ `vi` + `en`, hay thêm ngôn ngữ khác ngay từ đầu? | mỗi ngôn ngữ thêm một bảng giao diện và một lượt dịch |
| — | "V3 Federation" mà V4 nhắc **chưa có trên `main`** | cần bản V3 để nhập, hoặc coi · 30 + · 32 là đủ |
