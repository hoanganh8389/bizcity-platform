# Kế hoạch tách gói chung `@bizcity/platform`

<!-- [2026-11-24 03:10 PM Johnny Chu - Chu Hoàng Anh] PLATFORM-SPLIT — chủ chốt 2026-11-24: "tách thành gói chung @bizcity/platform" (không fork vào từng app); "để open-cake làm bản đầu" lớp dữ liệu mềm. Kế hoạch xuyên repo, chủ là open-hub (canon §2.1). -->

> <!-- [2026-12-05 03:14 PM Johnny Chu - Chu Hoàng Anh] CANON-HOME-2 — dời từ open-hub về bizcity-platform docs/canon (chủ chốt 2026-12-05); nội dung không đổi -->
> **Phiên bản:** 1.1.0-draft · 2026-11-27 (§6 repo open-core, bước C0–C8) · 1.0.0-draft · 2026-11-24 · **Thuộc:** bộ canon Bizcity — bizcity-platform `docs/canon/` (R-CANON-5, R-CANON-14 bậc 6)
> **Chạm:** open-ketoan (nguồn hiện tại, mức **K3**) · repo gói chung mới · open-cake (người dùng thứ hai, bản đầu lớp mềm) · về sau open-pos-backend, twin-brain nếu chuyển sang TypeScript

## 1. Quyết định

| Mã | Quyết định |
|---|---|
| **D-PLAT-1** | Không fork `packages/platform` vào từng app. Một nguồn duy nhất: gói **`@bizcity/platform`** và các gói nền đi cùng, phát hành có phiên bản, mọi app phụ thuộc |
| **D-PLAT-2** | Gói nền sống ở **repo riêng** (đề xuất `bizcity-platform`, Q-PLAT-1), monorepo npm workspaces: `@bizcity/platform` · `@bizcity/contracts` (hợp đồng nền) · `@bizcity/module-sdk` · `@bizcity/ui-kit` · `@bizcity/cli` · `@bizcity/conformance` (khung selfcheck) |
| **D-PLAT-3** | Platform **không biết nghiệp vụ** của app nào (LAYOUT-1 nâng cấp hệ): không kế toán, không CRM. Thứ gì của kế toán ở lại open-ketoan; app gắn vào qua cổng đăng ký (mẫu `registerLedgerSubmitter` đã có) |
| **D-PLAT-4** | **Lớp dữ liệu mềm** (`user_meta`, `entity_meta`, `record_types`, `records` — canon R-CANON-15) làm **bản đầu ở open-cake** (`open-cake/packages/flex`, tên `@bizcity/flex`), dựa trên cổng của platform; **thăng vào `@bizcity/platform`** khi app thứ hai (open-ketoan) dùng — đúng R-KER-8 "lõi nhận khi ≥ 2 nơi cần". `setting_values` (options) đã có ở platform, giữ nguyên |
| **D-PLAT-5** | Migration của nền tách khỏi dãy số của app: gói chung mang `migrations/platform/NNNN_*.sql`, bảng theo dõi ghi **nguồn** (`platform` / `app` / `mod_<key>`); app chạy migration nền trước, của mình sau |
| **D-PLAT-6** | Phiên bản SemVer; **mỗi PR vào gói chung chạy bộ test của mọi app đang dùng** (ma trận CI: open-ketoan + open-cake); phá ⇒ major + ADR + hai bản song song ≥ 2 lần phát hành (VER-3) |

## 2. Hiện trạng đọc mã (open-ketoan main `6ad77b6`)

| Sự thật | Ở đâu |
|---|---|
| Gói đã tên `@bizcity/platform` 0.1.0, nằm trong monorepo open-ketoan | `packages/platform/package.json` |
| Phụ thuộc `@ketoan/contracts` — **17** chỗ import | `packages/platform/src/**` |
| **31 / ~50** file có chữ `ketoan` / `accounting` / `ledger` (tên DB, vai `ketoan_app`, mã lỗi kế toán, móc sổ) — chưa phân loại thật / giả | `config/env.ts`, `core/{actions,audit,auth,errors,http,logger,metrics,settings,workflow,…}.ts`, `db/{module-db,site-*,types}.ts` |
| Có phần **thuộc kế toán**: `masterdata/{partner.repository,catalog-ensure,default-warehouse}.ts`, `core/catalog-warn.ts`, `core/quy-tac.ts` (cần kiểm), `documents/signature.routes.ts` | — |
| **Máy nhiều site PHASE-039 đã nằm trong platform**: `db/site-registry.ts`, `site-provisioner.ts`, `site-migrate.ts`, `site-backup.ts`, `site-lifecycle.ts` | ⇒ open-cake nhận nhiều site **từ gói chung**, không viết lại |
| `@bizcity/module-sdk` 1.0.0 phụ thuộc platform + `@ketoan/contracts`; `@bizcity/ui-kit` chỉ peer React; `@bizcity/cli` chỉ `pg` | `packages/*/package.json` |
| 178 migration chung một dãy; bảng nền (tenants, users, audit_logs, outbox, settings, documents…) lẫn với bảng kế toán | `db/migrations/` |

## 3. Các bước (mỗi bước một PR, có đường lùi)

| Bước | Repo | Việc | Xong khi |
|---|---|---|---|
| **P0 Kiểm kê** | open-ketoan (chỉ tài liệu) | phân loại từng file platform + từng export `@ketoan/contracts`: **nền** / **kế toán** / **trộn cần tách**; danh sách bảng nền trong 178 migration | bảng kiểm kê được Nhóm Lõi duyệt |
| **P1 Hợp đồng nền** | gói chung | `@bizcity/contracts`: phong bì API, `ERROR_CATALOG` lõi (mã chung), khuôn sự kiện, bằng chứng, `DOC_LINK_ROLES`, authz, settings, module manifest, MCP. `@ketoan/contracts` **re-export** phần nền + giữ phần kế toán | open-ketoan build xanh không đổi hành vi |
| **P2 Tách platform** | gói chung | `git subtree split --prefix=packages/platform` (giữ lịch sử) → repo gói chung; bỏ `masterdata/`, phần kế toán về open-ketoan (`packages/ketoan-platform-ext` hoặc kernel); tên DB / vai / tiền tố cấu hình qua `config` (không cứng `ketoan`) | gói build độc lập, test đơn vị xanh |
| **P3 Migration nền** | gói chung + open-ketoan | `migrations/platform/` + bảng theo dõi có cột `source`; **baseline** cho DB open-ketoan đang chạy: đánh dấu migration nền đã áp, không chạy lại; diễn tập trên bản sao DB thật (bài học #17) | `kiem-nang-cap.sh` xanh trên bản sao |
| **P4 Phát hành** | gói chung | `0.2.0` lên registry (Q-PLAT-2), SBOM, CHANGELOG; CI ma trận | open-cake cài được bằng `npm i @bizcity/platform` |
| **P5 open-cake dùng** | open-cake | PHASE-002 phụ thuộc gói 0.2.x; `packages/flex` bản đầu (D-PLAT-4) | `/health/ready` của cake chạy trên gói chung |
| **P6 open-ketoan dùng** | open-ketoan (K3, ADR) | thay `packages/platform` bằng phụ thuộc gói; giữ tệp chuyển tiếp một bản | test + selfcheck + migrate-upgrade xanh |
| **P7 Thăng lớp mềm** | gói chung | `@bizcity/flex` từ open-cake vào `@bizcity/platform` khi open-ketoan cần | hai app chạy cùng bản lớp mềm |

<!-- [2026-11-24 03:30 PM Johnny Chu - Chu Hoàng Anh] PLATFORM-SPLIT — chủ (2026-11-24): open-cake làm trước, open-ketoan làm sau. -->
> **Thứ tự sửa 2026-11-24 (chủ dự án, open-cake ADR-0003):** làm **open-cake trước** — nền hợp đồng (cake PHASE-002) và UI/UX trên hợp đồng (cake PHASE-003) không cần gói chung. Khi cake cần khung chạy, `bizcity-platform` được dựng bằng **bản sao chỉ đọc** (`git subtree split`) của `open-ketoan/packages/platform`, tổng quát hoá ngay trong repo gói chung (P2 làm ở phía gói chung). Các bước **trong** open-ketoan — P0 (kiểm kê, PR #617 đã có), P1 re-export, P3 baseline migration, P6 chuyển open-ketoan sang dùng gói — **hoãn**, PR về bản nháp.

**open-cake không bị chặn lâu:** P0–P4 là đường găng của PHASE-002 cake. Trong lúc chờ, cake làm được PHASE-001 (chốt D / Q), thiết kế care-kernel trên giấy, `packages/flex` trên giao diện cổng (interface) của platform.

## 4. Luật của gói chung

| Mã | Luật |
|---|---|
| R-PLAT-1 | Không import gói nghiệp vụ (`@ketoan/*`, `@cake/*`); không chuỗi nghiệp vụ cứng (`ketoan`, `crm`) — đọc từ cấu hình app |
| R-PLAT-2 | App gắn nghiệp vụ qua **cổng đăng ký** (`registerLedgerSubmitter`, `registerTouchSubmitter`, `registerCapabilities`, `registerErrorReasons`) |
| R-PLAT-3 | Thêm vào gói chung chỉ khi ≥ 2 app cần hoặc là hạ tầng chung theo canon (R-KER-8, R-CANON-14 bậc 6); ADR ở repo gói chung, ghi vào canon (bizcity-platform `docs/canon/`) |
| R-PLAT-4 | Mỗi thay đổi có dấu R-SIG, mức K0–K3, CHANGELOG, test ma trận app |
| R-PLAT-5 | Không phụ thuộc mới khi chưa có lý do ghi trong ADR (R-KER-8) |

## 6. Sửa 2026-11-27: gói chung sống ở repo open-core (R-CANON-17)

<!-- [2026-11-27 11:08 PM Johnny Chu - Chu Hoàng Anh] PLATFORM-SPLIT — chủ chốt Q-CORE-1…4 (bizcity-platform NC-003): ba vai, ba repo -->

| Trước | Nay |
|---|---|
| D-PLAT-2: gói nền ở repo `bizcity-platform` | gói `@bizcity/*` ở repo **`open-core`** (chỉ mã, semver một số chung); `bizcity-platform` = **open-platform** (chuẩn `BIZCITY-*` + bộ kiểm), không còn mã chạy sau bước C2 |
| P2 tách platform · P4 phát hành | **C1** tạo open-core · **C2** dời `packages/*` (giữ lịch sử), phát hành 0.3.0 |
| (chưa có) | **C3** gom bản nền mới của open-ketoan (secrets, `external_sub`, tool-password…), **đóng băng** `open-ketoan/packages/platform` |
| P1 hợp đồng nền · phần kế toán về open-ketoan | **C4** rút kế toán khỏi lõi: `PlatformConfig`, cổng còn thiếu, `@open-ketoan/{contracts,kernel}` |
| P5 open-cake dùng · P7 thăng lớp mềm | **C5** lõi nhận Storage, Records / Meta, Cache, server, web-shell từ open-cake |
| P3 baseline migration · P6 open-ketoan dùng | **C6** open-ketoan dùng open-core (K3, ADR-0040), migration theo cột `source` + baseline |
| (chưa có) | **C7** open-setup `Bizcity App Instance` + `core_version` · **C8** open-core 1.0 + `create-app` |

Luật R-PLAT-1…5 giữ nguyên mã và nội dung, áp ở repo open-core. Chi tiết, phân loại từng tệp, rủi ro: [NC-003](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/research/NC-003-TACH-OPEN-CORE.md).

## 5. Câu hỏi — đã chốt 2026-11-24

<!-- [2026-11-24 03:18 PM Johnny Chu - Chu Hoàng Anh] PLATFORM-SPLIT — chủ dự án đồng ý cả ba đề xuất; repo đã tạo, P0 đã mở PR. -->

| Mã | Câu hỏi | Chốt |
|---|---|---|
| Q-PLAT-1 | Tên repo gói chung | **`bizcity-platform`** (công khai, GPL-2.0-or-later) — đã tạo: https://github.com/hoanganh8389/bizcity-platform |
| Q-PLAT-2 | Phát hành ở đâu | **GitHub Packages** của `hoanganh8389` trước; npm công khai `@bizcity` khi có người dùng ngoài |
| Q-PLAT-3 | Ai làm P0–P3 trong open-ketoan | **theo R-FLOW của open-ketoan**: giữ chỗ + PR. Đang chạy: PHASE-041 — giữ chỗ [#616](https://github.com/hoanganh8389/open-ketoan/pull/616), P0 kiểm kê [#617](https://github.com/hoanganh8389/open-ketoan/pull/617). P2 chờ dòng NT-HT-003 trả các tệp chồng |
