# ADR-0008: Open BA là nơi công bố thư viện có ký; bizcity-platform giữ chuẩn và công cụ

<!-- [2026-12-22 01:52 PM Johnny Chu - Chu Hoàng Anh] OPEN-BA-CUTOVER — chủ chốt hướng 2026-12-22: tách Open BA khỏi bizcity-platform kể cả nơi ký -->

**Trạng thái:** **Đề xuất** — hướng do chủ chốt 2026-12-22 ("tách cả nơi ký"); cách làm C1–C6 và Q-OBA-1…3 chờ duyệt · **Ngày:** 2026-12-22 · **Mức:** K2 (đổi bên công bố dữ liệu có ký mà plugin trên bizcity.vn tin) · **Liên quan:** [ADR-0004](ADR-0004-cpt-la-projection-so-su-kien-rieng.md), [ADR-0007](ADR-0007-open-neuralese-o-platform.md), chuẩn [LIBRARY-ACTIVITY](../standard/BIZCITY-LIBRARY-ACTIVITY-v1.md), kế hoạch chi tiết [open-ba docs/CUTOVER.md](https://github.com/hoanganh8389/open-ba/blob/main/docs/CUTOVER.md)

## Bối cảnh

Chủ dự án đổi tên Open Library thành **Open BA** (Open Business Analysis) và tách thành repo độc lập [hoanganh8389/open-ba](https://github.com/hoanganh8389/open-ba) (`repo_id` 1506691737, MIT, public, tạo 2026-12-22), với nhiệm vụ làm thư viện BA cho dev viết phần mềm quản trị doanh nghiệp. Khi được hỏi tách tới đâu, chủ chọn **tách cả nơi ký** (không chỉ tách nội dung).

Hiện trạng (`origin/main` bbb0e46, 2026-12-22):

- `library/manifest.json` thế hệ 41, ký 2026-12-16 bằng khoá `bizcity-library-2026`; kiểm lại hôm nay: VERIFIED, 6 tệp Silk khớp sha256.
- `tools/library-activity.mjs::buildManifest` viết cứng `publisher.repo_slug = 'hoanganh8389/bizcity-platform'`.
- Plugin tracking-open-library 0.21.1: `BOL_SOURCE_REPO` mặc định bizcity-platform; `judge` bắt `repo_slug` và `publisher.repo_slug` bằng `BOL_SOURCE_REPO`, chặn thế hệ lùi, và lưu **một** thế hệ đang hoạt động không tách theo bên công bố; khoá tin cậy gắn đúng một `publisher_repo_slug`.

## Quyết định (đề xuất)

1. **open-ba là nơi công bố `library/`** sau khi chuyển xong: manifest, `_silk`, `_neuralese`, `_activity`, `repos.json`, `allowlist.json`, các thư mục chiếu khác. Khuôn `bizcity_library_*@1`, định danh tài sản, đường tệp trong `library/` không đổi.
2. **bizcity-platform giữ chuẩn và công cụ** (`silk.mjs`, `library-*.mjs`, `neuralese-publish.mjs`, schema, vector). Không chép công cụ sang open-ba: open-ba gọi công cụ Platform ghim SHA (Zero Core Duplication).
3. **Công cụ nhận bên công bố làm tham số** (đợt C1): `--publisher <owner/repo>` và `--root <thư mục>` thay chuỗi cứng; mặc định giữ bizcity-platform cho tới C5. Thêm vector test cho bên công bố khác. Không đổi khuôn manifest.
4. **Mỗi bên công bố một khoá** (đề xuất Q-OBA-1): khoá mới `open-ba-library-2026` gắn `publisher_repo_slug = hoanganh8389/open-ba`, khoá riêng ở máy chủ dự án ngoài repo. Khoá cũ giữ active tới hết C5.
5. **Một bộ đếm thế hệ chung** trong lúc song song: lần công bố nào cũng lấy `max(thế hệ Platform, thế hệ open-ba) + 1`, để plugin không chặn vì thế hệ lùi khi chuyển nguồn hoặc khi lùi bản.
6. **Plugin đổi nguồn mặc định bằng bản phát hành mới** (C4), không nhờ sửa `wp-config.php`; chủ tự triển khai. Giá trị `BOL_SOURCE_*` / `BOL_TRUSTED_KEYS` có sẵn trong `wp-config.php` thắng mặc định, nên phải kiểm (chỉ đọc) trước khi triển khai.
7. **Platform thôi công bố ở C5**: `library/` đóng băng ở thế hệ cuối, thêm `library/MOVED.md`; không xoá ít nhất một bản phát hành (Q-OBA-2).

## Đợt và điều kiện qua

| Đợt | Việc | Điều kiện qua |
|---|---|---|
| C0 | Repo open-ba (bản đồ, playbook, tra cứu, scoreboard, con trỏ tới thư viện đang ký ở đây) | xong 2026-12-22, `npm run check` ĐẠT |
| C1 | ADR này được duyệt; công cụ nhận `--publisher` / `--root`; vector | `npm test`, `silk.mjs --self-test`, `maturity --self-test`, `standard-check` ĐẠT; ma trận open-ketoan + open-cake |
| C2 | Khoá `open-ba-library-2026` | chủ xác nhận khoá công khai |
| C3 | open-ba công bố song song, thế hệ N+1, ký khoá mới; plugin vẫn đọc Platform | verify VERIFIED; `tests/run.php` của plugin chạy `judge` với nguồn open-ba |
| C4 | Plugin 0.22.0 mặc định nguồn open-ba, khoá nhúng cả hai | đường cũ, VI, ETag, chữ ký, phát lại, thế hệ, last-good, thu hồi, lùi bản |
| C5 | Platform đóng băng `library/` + `MOVED.md`; công cụ tra mặc định đọc open-ba | không còn `INDEX_STALE` ngoài dự kiến |
| C6 | `repos.json` sang open-ba, thêm open-ba với `repo_id` thật và tệp đồng ý | audit Growth 0 lỗi |

## Phương án đã loại

| Phương án | Vì sao không |
|---|---|
| Chỉ đổi tên, giữ nơi ký ở Platform | chủ đã chọn tách cả nơi ký |
| Dời cả công cụ sang open-ba | hai bản công cụ (chuẩn ở Platform, mã ở open-ba) hoặc chuẩn rời khỏi Platform; trái ADR-0007 và Zero Core Duplication |
| Ký lại bằng khoá cũ, đổi `publisher_repo_slug` của khoá cũ | mọi site đang tin khoá cũ cho Platform sẽ báo `WRONG_PUBLISHER` cùng lúc; không có giai đoạn song song, không lùi được |
| Đổi nguồn bằng hằng `BOL_SOURCE_*` trong `wp-config.php` | luật triển khai: không nhờ sửa `wp-config.php` của bizcity.vn; bản phát hành plugin lùi được |

## Hệ quả

- Repo app và kit đọc thư viện tĩnh ở `bizcity-platform/library/` phải đổi sang open-ba trước C5; khối AGENTS chung đổi link ở PR đổi tên hiển thị.
- Bộ đếm thế hệ chung là trạng thái phải giữ ở hai repo trong lúc song song; quên thì plugin chặn đúng luật (an toàn) và trang báo STALE sau 2 giờ.
- Không đổi DB, REST namespace, shortcode, HMAC webhook, slug plugin.

## Đường lùi

C3: xoá `library/` ở open-ba. C4: Platform ký thế hệ cao hơn thế hệ cao nhất của open-ba bằng khoá cũ, cài lại plugin 0.21.1. C5: bỏ `MOVED.md`, Platform công bố lại. Không đợt nào mất dữ liệu; lỗi đồng bộ để plugin giữ thế hệ tốt gần nhất.

## Câu hỏi mở

- **Q-OBA-1:** khoá mới cho open-ba (đề xuất) hay ký lại bằng khoá cũ với `key_id` mới?
- **Q-OBA-2:** `library/` ở Platform giữ đóng băng bao lâu sau C5 (đề xuất: ít nhất một bản phát hành open-silk)?
- **Q-OBA-3:** thêm đường `/open-ba/` trên bizcity.vn và chuyển 301 từ `/open-library/` theo từng đường sau khi kiểm đủ, hay giữ `/open-library/` làm đường chính?
