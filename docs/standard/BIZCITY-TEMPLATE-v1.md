# `bizcity_template@1` — Khuôn mẫu app (template drop-in)

<!-- [2026-12-04 06:40 PM Johnny Chu - Chu Hoàng Anh] TPL-0.1 — chủ chốt 2026-12-04 (đặc tả OpenSilk DX/AX §5.2, P1-A): chuẩn MỚI cho khuôn mẫu, tách khỏi bizcity_app@1 (app đang chạy); lệnh tạm ở tools/ của open-silk, @bizcity/cli (lane R) gom sau; hai khuôn đầu: minimal-app + personal-assets. -->

> **Phiên bản:** 0.1.0-draft · 2026-12-04 · **Trạng thái:** Nháp — chờ chủ dự án duyệt · **Trụ cột:** T1 (khuôn repo, manifest, CLI)
> **Đứng cạnh:** [APP-SKELETON](BIZCITY-APP-SKELETON-v1.md) (khuôn repo của một app) · [MODULE](BIZCITY-MODULE-v1.md) (gói mở rộng nạp vào app) · [CORE-FIRST](BIZCITY-CORE-FIRST-v1.md)
> **Bản mẫu:** open-silk `templates/minimal-app`, `examples/personal-assets` (dự kiến, PR sau khi chuẩn này được duyệt)

## 0. Một câu

**Khuôn mẫu là một thư mục có tệp `bizcity.template.json`: đọc tệp là biết khuôn tạo ra gì, chạy với lõi nào, lấy từ đâu — và tạo app từ khuôn không chạy một dòng mã nào của khuôn.**

## 1. Khuôn mẫu khác gì app, module, skill

| Thứ | Là gì | Lúc dùng | Chuẩn |
|---|---|---|---|
| **Khuôn mẫu** | điểm bắt đầu của một app: mã, đặc tả nghiệp vụ, test nghiệm thu, dữ liệu mẫu tổng hợp | lúc **tạo** (chép một lần, có nguồn gốc + phiên bản) | chuẩn này |
| App | thứ đang chạy, có trục / sổ / hợp đồng | lúc chạy | `bizcity_app@1` (`bizcity.app.json`) |
| Module | gói năng lực cắm vào app qua SDK | lúc cài / bật theo đơn vị | `bizcity_module@1` |
| Skill | hướng dẫn cho AI | lúc agent làm việc | — (không phải mã chạy) |

App tạo từ khuôn **không còn phụ thuộc khuôn**: sửa khuôn sau đó không đổi app đã tạo. Ghi nguồn gốc (§5) để biết app sinh từ khuôn nào, bản nào.

## 2. Tệp `bizcity.template.json`

Đặt ở gốc thư mục khuôn. Mọi đường dẫn trong tệp là **tương đối với thư mục khuôn**.

| Trường | Bắt buộc | Nghĩa |
|---|---|---|
| `contract` | ✓ | `"bizcity_template@1"` |
| `id` | ✓ | định danh ổn định, kebab-case (`minimal-app`, `personal-assets`); không đổi qua các bản |
| `name` | ✓ | tên hiển thị |
| `kind` | ✓ | `"app"` (0.1.0 chỉ có loại này; `module`, `screen` để bản sau — Q-TPL-3) |
| `version` | ✓ | semver của khuôn |
| `description` | ✓ | một câu: tạo ra app gì |
| `owner` | ✓ | người / nhóm giữ khuôn |
| `license` | ✓ | mã SPDX (vd `GPL-2.0-or-later`) |
| `provenance` | ✓ | `{ "source": "<repo hoặc đường dẫn>", "path": "<thư mục trong repo>" }`; `commit` (tuỳ chọn) khi phát hành |
| `compat` | ✓ | `{ "core": "<khoảng semver của @bizcity/platform>", "tested": "<bản lõi đã chạy test>" }` |
| `requires` | | `{ "node": ">=20", "postgres": ">=15" }`; `capabilities`: tên năng lực lõi khuôn dùng (từ sổ năng lực khi có — P2) |
| `files` | ✓ | danh sách **tường minh** tệp / thư mục được chép (thứ không có trong danh sách thì không chép) |
| `params` | | tham số khi tạo: `[{ "name": "appName", "label": "…", "pattern": "^[a-z][a-z0-9-]{1,40}$", "default": "…" }]` |
| `render` | | tệp được thay `{{tên-tham-số}}` khi chép (chỉ thay chuỗi, không chạy mẫu có mã) |
| `spec` | | đặc tả nghiệp vụ / phạm vi (vd `request.md`, `scope.json`) — nối truy vết yêu cầu → app |
| `acceptance` | ✓ | test nghiệm thu đi kèm (vd `["test/*.test.mjs"]`) — app tạo ra phải qua chính các test này |
| `seed` | | dữ liệu mẫu **tổng hợp** (không dữ liệu thật) |
| `deploy` | | hồ sơ chạy: `"local-dev"` (0.1.0); `compose`, `production` để bản sau |
| `digest` | ✓ | `sha256:<hex>` của nội dung các tệp trong `files` (§4) |

**Không có** trường `scripts`, `hooks`, `postinstall`, `preinstall` hay bất kỳ lệnh nào chạy lúc tạo. Manifest có các trường đó bị từ chối (R-TPL-6).

Ví dụ:

```json
{
  "contract": "bizcity_template@1",
  "id": "minimal-app",
  "name": "Minimal app",
  "kind": "app",
  "version": "0.1.0",
  "description": "Một thực thể, danh sách + form + chi tiết, chạy trên PostgreSQL thật.",
  "owner": "OpenSilk core",
  "license": "GPL-2.0-or-later",
  "provenance": { "source": "hoanganh8389/open-silk", "path": "templates/minimal-app" },
  "compat": { "core": ">=0.8.0-0 <0.9.0", "tested": "0.8.0-beta.1" },
  "files": ["app.mjs", "run.mjs", "migrations/", "test/", "README.md"],
  "params": [{ "name": "appName", "label": "Tên app", "pattern": "^[a-z][a-z0-9-]{1,40}$" }],
  "render": ["README.md"],
  "acceptance": ["test/*.test.mjs"],
  "deploy": "local-dev",
  "digest": "sha256:…"
}
```

## 3. Sổ khuôn cục bộ (local registry)

- Nguồn: các **thư mục đã cấu hình** (mặc định của repo + biến môi trường); quét `*/bizcity.template.json` một cấp. Không có CSDL marketplace, xếp hạng, tài khoản hay sổ từ xa (P4 mới làm).
- Lệnh tối thiểu (tên lệnh theo CLI của repo; tạm thời là công cụ trong `tools/`, `@bizcity/cli` gom sau):

```text
templates list                      # id · bản · lõi tương thích · KHỚP / KHÔNG KHỚP với lõi đang chạy · lỗi manifest nếu có
templates check <thư mục>           # kiểm §4 cho một khuôn (tác giả khuôn chạy trước khi gửi)
templates digest <thư mục>          # tính digest để tác giả ghi vào manifest
create <tên> --template <id|thư mục> [--dry-run] [--param k=v]
                                    # dry-run in kế hoạch tệp; không dry-run thì chép vào thư mục MỚI
```

## 4. Kiểm trước khi tạo

| Mã | Kiểm | Sai thì |
|---|---|---|
| TPL-1 | manifest đúng trường, đúng kiểu; không trường lệnh (R-TPL-6) | từ chối, chỉ đúng trường |
| TPL-2 | mọi đường dẫn tương đối, không `..`, không tuyệt đối; không liên kết tượng trưng trỏ ra ngoài thư mục khuôn | từ chối (path escape) |
| TPL-3 | `compat.core` khớp bản lõi đang dùng | từ chối, in bản lõi cần + bản đang có |
| TPL-4 | `digest` khớp nội dung tệp | từ chối: "khuôn đã đổi sau khi ghi manifest" |
| TPL-5 | mã nguồn của khuôn **không trỏ ra ngoài thư mục khuôn** bằng đường dẫn tương đối (vd `../../packages/…`); lõi tìm qua cách định vị của repo (vd biến môi trường / tìm thư mục gốc lõi) | từ chối, chỉ tệp:dòng |
| TPL-6 | thư mục đích chưa có hoặc rỗng | từ chối, không ghi đè |
| TPL-7 | tham số khớp `pattern` | từ chối, chỉ tham số |

Kiểm chỉ **đọc** tệp (văn bản, băm); không `import`, không `require`, không chạy lệnh của khuôn (R-TPL-1).

**Digest:** sắp xếp đường dẫn tương đối của mọi tệp thuộc `files` (thư mục thì lấy đệ quy), với mỗi tệp nối `đường-dẫn + "\0" + nội dung (xuống dòng LF) + "\0"`, băm sha256. Repo khuôn phải ép LF (`.gitattributes`) để digest không đổi theo máy.

## 5. Nguồn gốc trong app tạo ra

`create` ghi `bizcity.template.lock.json` ở gốc app mới:

```json
{ "template": "minimal-app", "version": "0.1.0", "digest": "sha256:…", "source": "hoanganh8389/open-silk", "path": "templates/minimal-app",
  "params": { "appName": "my-assets" }, "core": "0.8.0-beta.1", "createdAt": "2026-12-04T…Z", "createdBy": "<người chạy lệnh>" }
```

Tệp này là dữ liệu để nâng cấp / đối chiếu về sau (Q-TPL-4), không phải cấu hình chạy.

## 6. Luật

| Luật | Nội dung |
|---|---|
| R-TPL-1 | Tìm / kiểm khuôn chỉ đọc manifest và nội dung tệp; **không thực thi** mã của khuôn |
| R-TPL-2 | Chỉ chép đúng `files`; không đường dẫn thoát khỏi thư mục khuôn (TPL-2) |
| R-TPL-3 | Không tạo app từ khuôn không khớp lõi (TPL-3) hay sai digest (TPL-4) |
| R-TPL-4 | Không ghi đè: đích phải mới hoặc rỗng; `--dry-run` in trước kế hoạch tệp (R-STD-7) |
| R-TPL-5 | Ghi nguồn gốc `bizcity.template.lock.json` |
| R-TPL-6 | Không có lệnh chạy lúc tạo (`scripts` / `hooks` / `postinstall` …); không cần mạng, không khoá API ngoài phạm vi |
| R-TPL-7 | Khuôn không mang mã lõi: phụ thuộc `@bizcity/*` theo phiên bản (R-STD-1); không chép / fork lõi vào khuôn |
| R-TPL-8 | Khuôn mang test nghiệm thu; app vừa tạo phải qua test đó trên PostgreSQL thật trước khi báo "xong" (SKIP không phải PASS) |
| R-TPL-9 | Dữ liệu mẫu chỉ tổng hợp; không dữ liệu khách hàng thật trong khuôn (R-SEC) |

## 7. Bằng chứng để chuẩn lên "chấp nhận"

Theo đặc tả DX/AX §5.4 mục 1 và DX-AT-09:

1. Chép khuôn `minimal-app` vào sổ khuôn cục bộ → `templates list` thấy, KHỚP lõi → `create` → chạy dev → test nghiệm thu qua, trên **bản clone sạch**.
2. Khuôn thứ hai (`personal-assets`) qua cùng lệnh — chứng minh cơ chế không dính một app.
3. Test âm: manifest lỗi, `..` / liên kết thoát, lõi không khớp, digest sai, có trường `scripts`, đích không rỗng, mã trỏ `../../packages` ⇒ đều bị từ chối có hướng dẫn, không chạy mã khuôn.

## 8. Câu hỏi mở

- **Q-TPL-1** — Tên tệp: `bizcity.template.json` (đề xuất, cùng nếp `bizcity.module.json` / `bizcity.app.json`).
- **Q-TPL-2** — Sổ khuôn mặc định của open-silk quét `templates/` và `examples/` (khuôn có thể là app mẫu đang chạy, như `personal-assets`, không chép hai nơi). Đề xuất: có.
- **Q-TPL-3** — `kind: module | screen`: để bản sau, khi `module new` (open-ketoan) và `@bizcity/cli` gom về một chỗ.
- **Q-TPL-4** — Nâng cấp app đã tạo khi khuôn ra bản mới (so `lock` ↔ khuôn, tách tệp sinh / tệp đã sửa): để bản sau; 0.1.0 chỉ ghi nguồn gốc.

## Lịch sử

- **0.1.0-draft (2026-12-04):** <!-- [2026-12-04 06:40 PM Johnny Chu - Chu Hoàng Anh] TPL-0.1 --> bản đầu — manifest, sổ khuôn cục bộ, bảy phép kiểm TPL-1…7, chín luật R-TPL-1…9, bằng chứng để lên chấp nhận.
