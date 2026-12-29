# `bizcity_release@1` — Phiên bản, migration SQL, sao lưu, nâng cấp, phát hành

<!-- [2026-11-24 11:48 PM Johnny Chu - Chu Hoàng Anh] STD-1 — trụ cột T8: một cách đánh phiên bản, một cách đổi CSDL, một trình tự nâng cấp cho mọi app. Rút từ open-ketoan VERSIONING, RULE-RELEASE, RULE-DATABASE, R-BAK và cách phát hành gói nền ở repo này. -->

> **Phiên bản:** 1.1.0 · 2026-12-28 · **Trạng thái:** **Chấp nhận** — chủ dự án duyệt 2026-11-25 (1.0.0); §5b là bổ sung 1.1.0, chủ duyệt khi merge PR <!-- [2026-12-28 11:34 PM Johnny Chu - Chu Hoàng Anh] CER-L1 mục 3 --> <!-- [2026-11-25 10:30 AM Johnny Chu - Chu Hoàng Anh] STD-4 — chủ duyệt 2026-11-25 -->
> **Luật gốc:** open-ketoan `docs/standard/VERSIONING.md` (VER-1..5), `docs/rules/RULE-RELEASE.md` (R-REL-1..11), `RULE-DATABASE.md` (R-DB-*), `RULE-INFRASTRUCTURE.md` (R-BAK-1..6), `docs/ops/{RELEASE,DEPLOY,SAO-LUU-KHOI-PHUC}.md`.

## 0. Một câu

**CSDL chỉ đi tới; muốn lùi thì khôi phục bản sao lưu — vì vậy không có nâng cấp nào chạy trước khi có bản sao lưu đã thử khôi phục được.**

## 1. Bốn trục phiên bản (độc lập)

| Trục | Dạng | Tăng khi |
|---|---|---|
| Chuẩn | `bizcity_standard_map@1` | đổi bản đồ chuẩn có phá tương thích |
| Hợp đồng | `bizcity_<tên>@MAJOR` + SemVer trong đầu tệp | thêm trường tuỳ chọn = minor; phá = tệp `-v2`, `@2`, ADR |
| Gói / app | SemVer `vX.Y.Z` | theo CHANGELOG |
| Lược đồ CSDL | số migration cuối + `schema_version` | mỗi migration |

| Luật | Nội dung |
|---|---|
| VER-3 | bản lớn cũ chạy song song bản mới **≥ 2 bản phát hành hoặc 6 tháng**; bên nhận bỏ qua trường lạ |
| R-REL-7 | báo ngừng dùng trước một bản minor rồi mới gỡ |
| R-REL-2 | `CHANGELOG.md` có mục `## [Chưa phát hành]`; mỗi thay đổi một dòng có ngày, mức K0–K3 nếu đụng nền |
| R-REL-1 | phát hành = tag `vX.Y.Z`; `GET /api/v1/system/health` trả phiên bản app, kernel, chuẩn |
| R-STD-REL-1 (mới) | phiên bản trong `package.json` / tiêu đề plugin, tag và CHANGELOG **phải khớp**; công cụ đóng gói kiểm trước khi phát hành (bản mẫu: `tools/dong-goi.mjs`) |

## 2. Migration: SQL là nguồn sự thật

| Luật | Nội dung | Kiểm |
|---|---|---|
| R-DB-14 (T0) | lược đồ là **tệp SQL**; không ORM sinh lược đồ; kiểu Kysely đi theo migration | SC-DATA-7 |
| R-DB-1 · R-DB-3 | `db/migrations/NNNN_mo_ta_khong_dau.sql`, chỉ thêm, số duy nhất, không hở | SC-DATA-1 |
| R-DB-15 | tệp đã phát hành **không sửa một byte**; khoá bằng checksum | `locks/migrations.lock.json`, `scripts/kiem-nang-cap.sh` |
| R-DB-4 | mỗi tệp một giao dịch; khoá tư vấn khi chạy (không hai tiến trình cùng migrate) | — |
| R-DB-5 | bảng, cột có `COMMENT ON` tiếng Việt | SC-DATA-3 |
| R-REL-5 | không có migration lùi; lùi = khôi phục sao lưu | — |
| R-DB-19 | migration do AI viết phải qua người duyệt và có sao lưu trước | — |
| — | số migration / ADR lấy bằng công cụ khi nhiều nhánh song song | `scripts/so-tiep-theo.mjs migration \| adr \| kiem` |
| R-STD-REL-2 (mới) | **dải số theo nguồn**: nền `00xx` (từ `@bizcity/platform`, `PLATFORM_MIGRATIONS_DIR`), app `01xx` trở lên; một trình chạy cho mọi nguồn, trùng tên ⇒ dừng | D-PLAT-5; open-cake `apps/api/src/migrate.ts` |
| R-SITE-11 | migration không ghi cứng tên CSDL, tên vai (để chạy được trên mọi site) | — |
| — | tiền `numeric(18,2)`; khoá chính bigint identity hoặc ULID cho ID trục | SC-DATA-4, SPINE §2 |

Chạy migration là **job riêng** (`db-migrate` trong compose) bằng vai chủ; API chỉ kiểm sẵn sàng và trả 503 `NOT_READY` khi còn thiếu.

## 3. Sao lưu

| Luật | Nội dung | Công cụ ở bản mẫu |
|---|---|---|
| R-BAK-1 | `pg_dump` hằng ngày, giữ 14 bản | `scripts/sao-luu.sh` |
| R-BAK-2 | khôi phục tới thời điểm (PITR): RPO ≤ 15 phút, RTO ≤ 4 giờ | `infrastructure/backup/docker-compose.pitr.yml`, `scripts/dien-tap-pitr.sh` |
| R-BAK-3 | **bản sao lưu chưa thử khôi phục coi như chưa có**: thử hằng tuần, ghi nhật ký | `scripts/kiem-khoi-phuc.sh` |
| — | nhiều site: sao lưu từng site, tự kiểm bằng `pg_restore --list`; khôi phục vào CSDL tạm rồi đổi tên | `bizcity site backup \| restore` |
| R-STD-REL-3 (mới) | thao tác có thể mất dữ liệu của khách (khôi phục mặc định, nâng cấp ảnh, nhập bản sao lưu) phải: tự sao lưu trước, có chạy thử (`--dry-run`), cảnh báo rõ bằng lời | chủ chỉ đạo; open-ketoan |

## 4. Nâng cấp

Trình tự cố định (R-REL-9, R-SITE-8..10), chỉ qua một script (`scripts/cap-nhat.sh`):

```text
1. sao lưu  →  2. kéo mã / ảnh mới  →  3. migrate (nhiều site: bản mẫu trước, rồi từng site, mỗi site sao lưu trước)
→ 4. khởi động  →  5. kiểm sức khoẻ + diagnostics  →  6. ghi phiên bản
site lỗi migration bị chặn riêng (SITE_MIGRATION_FAILED), các site khác chạy tiếp
```

CI thử nâng cấp **từ bản phát hành trước** lên bản hiện tại (`migrate-upgrade`).

## 5. Đóng gói và phát hành

| Thứ | Cách | Trạng thái |
|---|---|---|
| Gói nền `@bizcity/*` | tag ⇒ build + test ⇒ `tools/dong-goi.mjs` ⇒ tệp `.tgz` đính kèm GitHub Release; app cài bằng URL có phiên bản. **Q-REL-1 (chủ duyệt 2026-11-25): giữ kênh này** cho tới khi có tổ chức npm `@bizcity` | đang chạy (v0.2.0) |
| App Node | ảnh Docker (`docker/api.Dockerfile`, `web.Dockerfile`), tài liệu đọc lúc chạy phải nằm trong ảnh (SC-REL-3) | đang chạy ở open-ketoan |
| Plugin WordPress | tệp zip theo tag; `Version:` trong tiêu đề plugin khớp tag | mỗi repo tự làm |
| Nhãn OCI, SBOM, checksum, tag có chữ ký (R-REL-8) | — | **mới trên giấy**: open-ketoan chưa có `release.yml`, chưa có tag |

## 5b. Bản phát hành lõi và gói module di động (đề xuất 1.1.0 — chờ chủ duyệt khi merge) <!-- [2026-12-28 11:34 PM Johnny Chu - Chu Hoàng Anh] CER-L1 mục 3 -->

Phần này ghi bằng chữ các hình dạng đã có trong mã open-backend (trước đây chỉ có mã). Không thêm khuôn mới, không đổi nghĩa `bizcity_release_manifest@1`. Nguồn: open-backend PHASE-009 doc 62 §7 mục 3, doc 63 A3–A5. Mã đọc / ghi: `tools/dong-goi.mjs`, `packages/cli/src/release-check.mjs` (lõi); `packages/cli/src/module-pack.mjs`, `module-install-artifact.mjs`, `@bizcity/module-sdk/artifacts` (module).

### 5b.1 Bản phát hành lõi — `release-manifest.json` (`bizcity_release_manifest@1`)

| Trường | Nghĩa |
|---|---|
| `schema` | `bizcity_release_manifest@1` |
| `version` | SemVer của bộ phát hành (mọi gói `@bizcity/*` chung một số) |
| `source` | `{ repo, commit (40 hex), dirty }` — commit nguồn; `dirty: true` là cây có sửa chưa commit |
| `install` | `{ base }` — URL gốc để tải các `.tgz` |
| `packages[]` | `{ name, file, bytes, sha256, integrity (sha512 kiểu npm), bizcityDeps[] }` cho từng gói |
| `apiSurface` | `{ file, sha256 }` của vân bề mặt API, hoặc `null` |
| `migrations` | sổ migration lõi: tên + checksum như bộ chạy migration |
| `sbom` | `{ file: "sbom.cdx.json", format: "CycloneDX 1.5", sha256 }` |
| `inheritance`? | tuỳ chọn (ADR-0019 D2): hồ sơ kế thừa; có thì phải hợp lệ, bộ đọc cũ bỏ qua |

`SHA256SUMS` (khuôn `sha256sum`) phủ mọi `.tgz`, SBOM và chính manifest. Không ghi giờ: cùng nguồn + cùng cây phụ thuộc ⇒ cùng tệp. Kiểm: `bizcity release check` (SC-UC-1…7).

**Phần module của bản phát hành lõi:** không có. Bản phát hành lõi không liệt kê module của app. Mỗi module phát hành riêng bằng biên nhận ở 5b.2. Đó là chỗ duy nhất ghi digest của module.

### 5b.2 Gói module — `bizcity module pack <thư mục>` ⇒ biên nhận `module-artifact.json` (`bizcity_module_artifact@1`)

Thư mục đầu ra có bốn tệp: `<key>-<version>.tgz` (ustar + gzip tất định, không giờ), `sbom.cdx.json`, `module-artifact.json`, `SHA256SUMS` (phủ ba tệp kia).

| Trường biên nhận | Nghĩa |
|---|---|
| `schema` | `bizcity_module_artifact@1` |
| `module` | `{ id?, key, version }` — đọc từ manifest trong gói |
| `artifact.file` | tên tệp `.tgz` (không thư mục) |
| `artifact.sha256` | **digest D** = `sha256:<64 hex>` của thư mục mã sau khi giải nén — cùng phép băm với `module_registry.build_hash` (`hashModuleDir`), không phải băm tệp tgz |
| `artifact.integrity` | `sha512-<base64>` của chính tệp `.tgz` |
| `artifact.sourceCommit`? | commit git 40 hex của mã nguồn |
| `files`, `sbom` | số tệp trong gói; `{ file, format, sha256 }` của SBOM |
| `signed` | `false` — chưa ký (Q009-24), chưa có lệnh đăng |

Luật nội dung gói (pack và verify cùng một luật): chỉ tệp thường. Không được có liên kết, mục tar lạ, đường dẫn thoát ra ngoài (`..`, tuyệt đối), `node_modules`, hay script cài trong `package.json` (`preinstall`, `install`, `postinstall`, `prepare`…). Manifest trong gói **không** mang `artifact`: một tệp không thể chứa băm của chính nó. `artifact` (bizcity_module@1 §3) chỉ nằm ở biên nhận và ở khoá của host. Kiểm: `bizcity module verify <thư mục|.tgz>`.

### 5b.3 Khai báo cài đặt — đọc từ manifest trong gói (bizcity_module@1 1.8)

| Trường manifest | Dùng lúc cài |
|---|---|
| `requires.core` | dải SemVer của lõi; lõi ngoài dải ⇒ từ chối |
| `requires.capabilities[]`, `ports.requires[]` | năng lực / cổng phải có ở host. Một nhu cầu khai ở cả hai chỗ chỉ báo **một** lần |
| `ports.provides[]` | cổng module cấp cho host |
| `libraries[]` (`version`, `contentHash`) | thư viện bắt buộc phải có và khớp ghim |
| `degradation` | `{ <năng lực / cổng>: block \| hide \| readonly }` — chỉ cứu đúng nhu cầu được khai |

**Host dẫn xuất, không danh sách viết tay:** host là `hostDescription()` = cổng đã đăng ký + thư viện đã nạp ở tiến trình cài. Thiếu nhu cầu mà không khai `degradation` ⇒ từ chối **trước khi ghi gì** (không thư mục, không khoá, không dòng `module_registry`). Có khai thì cài và báo `degraded: [{ key, reasons: [{ need, mode }] }]`.

### 5b.4 Bản ghi cài — khoá `module-artifacts.lock.json` (`bizcity_module_artifacts@1`)

`modules[]`: `{ key, id?, version, dir, file, sha256, integrity?, sourceCommit?, installedBy, installedAt, previous? { version, sha256 } }`. Sổ `module_registry`: `build_hash` = D; dòng `history` của lần cài có `source { kind: "artifact", file, sha256, integrity?, sourceCommit? }`.

### 5b.5 Luật

| Mã | Luật |
|---|---|
| R-REL-MOD-1 | Một gói, một digest: `artifact.sha256` của biên nhận = `build_hash` = `sha256` trong khoá = băm thư mục đã cài. Tính di động là cùng D trên mọi host, không chép mã |
| R-REL-MOD-2 | Gói bị sửa (SHA256SUMS, integrity, digest hay manifest lệch biên nhận) ⇒ từ chối ở bước verify, không ghi gì |
| R-REL-MOD-3 | Production: cùng `version`, khác D ⇒ `MODULE_IMMUTABLE`. Muốn đổi mã thì nâng phiên bản module |
| R-REL-MOD-4 | Gói không đè module mã nguồn của app (cùng `key` trong danh sách tĩnh, hay thư mục `modules/<key>` có sẵn không phải gói đã cài) |
| R-REL-MOD-5 | Lúc chạy chỉ nạp gói có băm thư mục khớp khoá. Mã bị sửa sau khi cài ⇒ không nạp, kèm lý do |
| R-REL-MOD-6 | Cài lỗi ⇒ trả lại thư mục và khoá cũ. Cài lại cùng D ⇒ `unchanged` |

**Đã kiểm ở đâu:** open-backend `packages/cli/test/module-pack.test.mjs` (A3), `module-install-artifact.test.mjs` (A4), `packages/platform/test/cer-a2-plan-checks.test.mjs` (A2), `cer-l1-purchase-contract.test.mjs`, `packages/cli/test/cer-a5-h2-host.test.mjs` (A5). A5 chỉ chứng minh cùng D **trong một host tham chiếu (H2)**, với module thử dạng Mua hàng. Cài cùng D ở open-ketoan (H1) và open-kiot (H3) chưa chạy.

**Chưa có:** chữ ký gói, nơi đăng / tải gói, liệt kê module trong bản phát hành lõi, schema JSON của ba khuôn trên.

## 6. Kiểm

| Mã | Lane | Kiểm | Có ở |
|---|---|---|---|
| SC-REL-1/2/3, SC-DATA-1/2/3/4/7 | HOUSE | changelog, migration, kiểu khớp lược đồ | open-ketoan selfcheck |
| `kiem-nang-cap.sh`, CI `migrate-upgrade` | HOUSE | checksum migration, nâng cấp từ bản trước | open-ketoan |
| SC-STD-REL-1 | HOUSE | có `CHANGELOG.md` với mục chưa phát hành; phiên bản trong manifest khớp `package.json` / tiêu đề plugin | `tools/standard-check.mjs` (mức cảnh báo) |
| SC-UC-1…7 <!-- [2026-12-16 12:01 PM Johnny Chu - Chu Hoàng Anh] PHASE-009 UIU-07a --> | HOUSE | bên phát hành lõi: bảy bước trước khi phát hành (bộ phát hành, phụ thuộc, hợp đồng, migration trên bản sao, bất biến + khôi phục, migration app trên bản ứng viên, sẵn sàng); báo cáo `bizcity_conformance_report@1` với `tool: release-check`, `standard: bizcity_release@1`. SKIP không bao giờ là PASS; không gắn tag, không phát hành | open-silk `bizcity release check` |

## 7. Khoảng cách hiện tại

| Repo | Thiếu |
|---|---|
| open-ketoan | chưa có tag, `package.json` còn 0.1.0, chưa có quy trình phát hành tự động |
| open-cake | CHANGELOG chỉ có mục chưa phát hành; sao lưu, nhiều site, phát hành là kế hoạch (PHASE-014 / 015) |
| plugin WordPress | chưa có luật chung về tag và changelog |
