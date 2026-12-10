# `bizcity_app_lock@1` — Khoá app sinh ra (`bizcity.lock.json`) và khối `runner`

<!-- [2026-12-05 07:12 PM Johnny Chu - Chu Hoàng Anh] UAR-PR1 — chuẩn mới thuộc trụ cột T1 (khuôn repo, manifest). Chủ duyệt Q-UAR-3 (2026-12-05, "ok 5 câu hỏi Q-UAR theo gợi ý"): khối `runner` là thuộc tính TUỲ CHỌN của bizcity_app@1; lockfile là chuẩn riêng vì là tệp sinh ra, khác vai với manifest viết tay. Nguồn: open-silk ADR-0012 D4, docs/uar/20-HOP-DONG.md §1–§2; mã: open-silk packages/server/src/lock.ts (UAR-02a, #329). -->

> **Phiên bản:** 0.1.0-draft · 2026-12-05 · **Trạng thái:** Nháp. Hình dạng khớp mã đã merge ở open-silk; trường chưa được sinh ra thì khai **tuỳ chọn**.
> **Máy đọc:** [`app-lock.schema.json`](../../schema/spine/app-lock.schema.json) · khối `runner` ở [`app-manifest.schema.json`](../../schema/spine/app-manifest.schema.json) (`$defs.Runner`) · vector [`app-lock.vectors.json`](../../schema/spine/vectors/app-lock.vectors.json), chạy bởi `node tools/spine-check.mjs` (SC-SPINE-2).
> **Liên quan:** [SPINE §5](BIZCITY-SPINE-v1.md) (manifest `bizcity.app.json`) · [TEMPLATE](BIZCITY-TEMPLATE-v1.md) · open-silk `docs/uar/20-HOP-DONG.md`.

## 0. Một câu

**Manifest nói app *muốn* chạy gì; lockfile nói app *đã được khoá* chạy đúng bản nào. Lockfile do công cụ sinh từ đúng tham số chạy, không ai viết tay; lệch thì production không sẵn sàng.**

## 1. Khối `runner` trong `bizcity.app.json`

Thuộc tính **tuỳ chọn** của `bizcity_app@1` (bản nhỏ, tương thích ngược): manifest không có `runner` vẫn hợp lệ — app đó chưa chạy bằng Universal App Runner.

| Trường | Bắt buộc | Nghĩa |
|---|---|---|
| `core` | có | khoảng semver của lõi (vd `^0.9.0`); phiên bản thật đã khoá nằm ở lockfile |
| `modules` | có | **một** tệp ES module xuất danh sách module tĩnh, đường tương đối `./…`; production không quét thư mục |
| `distribution` | không | `null` cho app độc lập; `{ id, range }` cho extension của khách dựng trên một Distribution |
| `migrations[]` | không | nguồn migration ngoài module `{ name, dir, legacy? }`; `legacy: true` cho lịch sử app có sẵn |
| `capabilities[]` | không | năng lực lõi app cần (`documents`, `storage`, `scheduler`…) |
| `profile` | không | `standard` \| `worker` \| `api-only` — hồ sơ **chạy máy**, không phải hồ sơ giao diện |
| `web.dist` | không | thư mục tệp tĩnh web-shell |

**Cấm** trong `runner`: secret, DSN, khoá API (schema đóng `additionalProperties: false`). Cấu hình chạy đi qua biến môi trường đã khai.

## 2. Lockfile `bizcity.lock.json`

| Khối | Bắt buộc | Nghĩa |
|---|---|---|
| `schema` | có | hằng `bizcity_app_lock@1` |
| `app` | có | `{ id, version }`; `sourceCommit` tuỳ chọn |
| `core` | có | `{ version }`; `packages` (tên → `{ url https, integrity }`) tuỳ chọn, chưa được sinh |
| `modules[]` | có | `{ key, version, hash, requires }`; `hash` dạng `sha256:<64 hex>` hoặc `null` (module không có thư mục để băm) |
| `migrations[]` | có | `{ source, file, sha256 }`; `sha256` là 64 hex (CRLF đã đổi LF trước khi băm) |
| `toolchain` | có | `{ node }`; `pnpm` tuỳ chọn |
| `digest` | có | `sha256:<64 hex>` của JSON canonical (khoá sắp xếp) của mọi khối trừ `digest` và `generatedAt` |
| `distribution`, `configSchema`, `registry`, `generatedAt` | không | khai trước để mở rộng không phải đổi chuẩn |

## 3. Luật

- **R-LOCK-1** — Lockfile do công cụ **sinh** từ đúng tham số chạy app; không viết tay. Sửa tay làm `digest` không khớp nội dung ⇒ bị phát hiện.
- **R-LOCK-2** — Băm module và checksum migration dùng **đúng phép của lõi** (`hashModuleDir`, `migrationChecksum`); không chế cách băm riêng.
- **R-LOCK-3** — Cùng đầu vào ⇒ cùng `digest`. `generatedAt` không nằm trong `digest`.
- **R-LOCK-4** — Ở production, lệch giữa lockfile và thực tế (băm module, checksum migration, phiên bản lõi đã cài, module thừa / thiếu) ⇒ **không sẵn sàng**, mã lỗi có cấu trúc. Không có "cập nhật băm để hợp thức hoá": cùng `version` khác `hash` bị chặn.
- **R-LOCK-5** — Lockfile và `runner` không chứa secret, DSN, khoá API.

## 4. Kiểm

`node tools/spine-check.mjs` chạy vector SC-SPINE-2 cho cả lockfile và `runner` (7 ca không hợp lệ của lockfile, 8 của `runner`). Kiểm một lockfile thật của repo khác bằng schema: `node tools/spine-check.mjs --manifest` chỉ áp cho `bizcity.app.json`; lệnh kiểm lockfile riêng chưa làm (bước sau, khi open-silk có `bizcity.lock.json` thật được commit).

## 5. Chưa làm

- Công cụ kiểm một `bizcity.lock.json` thật ngoài vector.
- Sinh `core.packages`, `app.sourceCommit`, `configSchema`, `registry`: open-silk chưa sinh (UAR-02a chỉ có `app`, `core.version`, `modules`, `migrations`, `toolchain.node`, `digest`).
- Cột trạng thái trên `module_registry`: hoãn tới UAR-04 (Q-UAR-2, chủ duyệt 2026-12-05).

## 6. Lịch sử

- **0.1.0-draft (2026-12-05):** bản đầu. Q-UAR-3 chốt theo gợi ý.
