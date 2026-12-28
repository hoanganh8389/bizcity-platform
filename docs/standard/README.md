# Bản đồ chuẩn nền Bizcity Open (`bizcity_standard_map@1`)

<!-- [2026-11-24 11:48 PM Johnny Chu - Chu Hoàng Anh] STD-1 — bản đồ chuẩn nền: bốn trục dữ liệu + mười ba trụ cột kỹ thuật, gom từ cái ĐANG CÓ ở open-ketoan (luật + mã + bộ kiểm) và open-cake (bản áp dụng gọn), để repo mới (MRP, HRM, …) đi cùng một hướng. Chủ chỉ đạo 2026-11-24: "bizcity-platform hình thành, định hình chuẩn hoá… như một hệ sinh thái liền mạch". -->

> **Phiên bản:** 1.0.0 · 2026-11-25 · **Trạng thái:** **Chấp nhận** — chủ dự án duyệt 2026-11-25 <!-- [2026-11-25 10:30 AM Johnny Chu - Chu Hoàng Anh] STD-4 — chủ duyệt 2026-11-25 -->
> **Đứng dưới:** [BIZCITY OPEN CANON](../canon/BIZCITY-OPEN-CANON-v1.md) (bizcity-platform `docs/canon/`, dời từ open-hub 2026-12-05 <!-- [2026-12-05 03:14 PM Johnny Chu - Chu Hoàng Anh] CANON-HOME-2 -->) · tầm nhìn chung: [chiến lược Agent-Centric](../strategy/BIZCITY-AGENT-CENTRIC-STRATEGY.md). Canon đặt luật; ở đây giữ **chuẩn kỹ thuật chi tiết, schema máy đọc và bộ kiểm**.
> **Máy đọc:** [`standards.json`](standards.json) · **Kiểm:** `node tools/standard-check.mjs --repo <thư mục repo>`
> **Bức tranh toàn hệ:** [docs/ARCHITECTURE.md](../ARCHITECTURE.md).

## 0. Một câu

**Một doanh nghiệp bật app nào cũng thấy cùng một mặt hàng, một khách, một chứng từ, một người dùng; app nào cũng được dựng, kiểm, phát hành và vận hành theo cùng một khuôn.**

## 1. Ba tầng luật

| Tầng | Ở đâu | Giữ gì | Ai đổi |
|---|---|---|---|
| 1. Canon | open-hub `docs/canon/` | vì sao, mô hình kinh doanh, một app một trục, bốn trục dữ liệu, điểm không được lệch | chủ dự án |
| 2. **Chuẩn nền** (tệp này) | bizcity-platform `docs/standard/` | chuẩn kỹ thuật xuyên app: hình trên dây, khuôn repo, bộ kiểm, bản mẫu tham chiếu | PR vào đây + chủ duyệt |
| 2b. **Mã lõi** | repo `open-core` (`@bizcity/*`) | hiện thực chuẩn tầng 2 cho mọi app TypeScript; phải qua bộ kiểm ở đây | PR vào open-core; đổi hành vi chuẩn ⇒ đổi tầng 2 trước <!-- [2026-11-27 11:03 PM Johnny Chu - Chu Hoàng Anh] NC-003 — chủ chốt Q-CORE-1…4: ba vai, ba repo; repo này là open-platform --> |
| 3. Luật của repo | `<repo>/docs/00-CANON.md`, `docs/rules/` | luật riêng của sản phẩm (R-CAKE-*, R-OKT-*…) | chủ repo, **không được nới** tầng 1–2 |

**Không đặt lại mã luật.** Luật kỹ thuật gốc (R-API-*, R-SEC-*, R-LOG-*, R-DB-*, R-SITE-*, R-CACHE-*, R-REL-*…) do [open-ketoan `docs/rules/`](https://github.com/hoanganh8389/open-ketoan/tree/main/docs/rules) định nghĩa và kiểm. Chuẩn nền chỉ nói: luật nào **bắt buộc xuyên app**, bản mẫu ở đâu, kiểm bằng gì, chỗ nào còn trống. Mã mới (R-STD-*, R-USER-*, R-WEBARCH-*) chỉ sinh ở chỗ chưa repo nào có luật. Khi một gói chuyển về đây (kế hoạch P2b–P7), tệp luật của gói đó chuyển theo.

## 2. Bốn trục dữ liệu xuyên suốt

Đây là thứ làm nên "liền mạch". Chi tiết ở [`bizcity_spine@1`](BIZCITY-SPINE-v1.md) (tám định danh thuộc bốn nhóm dưới đây).

| # | Trục | Định danh trên dây | Chủ | Chuẩn |
|---|---|---|---|---|
| 1 | **Master data** (hàng hoá, ĐVT, chi nhánh / kho, đối tượng công nợ) | `item_id` ULID · `uom` · `branch_code` · `partner.code` | open-ketoan | [SPINE](BIZCITY-SPINE-v1.md) §2 · `bizcity_item_master@1`, [`bizcity_item_lifecycle@1`](BIZCITY-ITEM-LIFECYCLE-v1.md) (1.0.0 <!-- [2026-12-05 06:55 PM Johnny Chu - Chu Hoàng Anh] UIF-1 -->), `bizcity_master_data@1` (open-ketoan) |
| 2 | **Chứng từ** | `doc_ref` = `<module>.<loại>:<id>` + `document_links(from, to, role)` | app phát hành chứng từ | [SPINE](BIZCITY-SPINE-v1.md) §2 · `bizcity_document@1` (open-ketoan) |
| 3 | **Khách 360** | `contact_id` ULID + danh tính có bằng chứng | open-cake | [SPINE](BIZCITY-SPINE-v1.md) §2 · `bizcity_contact@1`, `bizcity_touch@1` (open-cake) |
| 4 | **Người dùng** | `sub` = `wp:<id>` (người dùng tạo tại app chưa có `sub` cho tới khi nối với WordPress) | Hub WordPress cấp `sub`; **từng app làm chủ người dùng cục bộ, vai và quyền** | [IDENTITY](BIZCITY-IDENTITY-v1.md) · [USERS-ROLES](BIZCITY-USERS-ROLES-v1.md) |

**Luồng xuyên app trên bốn trục:** đơn từ CRM → đơn chờ POS → bàn giao vận chuyển → Kế Toán, đọc tồn cho app ngoài — [ORDER-FLOW](BIZCITY-ORDER-FLOW-v1.md) (nháp, `bizcity_order_flow@1`; kiểm `tools/order-flow-check.mjs`). <!-- [2026-11-25 06:00 PM Johnny Chu - Chu Hoàng Anh] ORDER-2 -->

Đi cùng bốn trục: **site / đơn vị** (`site` slug, `tenant` — xem [MULTISITE](BIZCITY-MULTISITE-v1.md) §1 về từ vựng) và **sự kiện** (outbox → webhook ký HMAC, `bizcity_event@1`).

## 3. Mười ba trụ cột kỹ thuật

Mỗi trụ cột có một tệp chuẩn, một bản mẫu tham chiếu đang chạy, và phép kiểm. Cột "Mức" là mức của **bản mẫu**, theo thang: **đạt** (có mã + phép kiểm chạy được) · **một phần** · **tài liệu** (mới có luật) · **chưa**. Không ghi "đạt" khi không có phép kiểm (R-ECP-SCORE).

| # | Trụ cột | Chuẩn | Bản mẫu | Mức |
|---|---|---|---|---|
| T1 | Khuôn repo, lớp, manifest, CLI, nếp làm việc | [APP-SKELETON](BIZCITY-APP-SKELETON-v1.md) (1.2.0: khuôn tài liệu bảy ô, ranh giới kiến trúc <!-- [2026-12-13 02:37 AM Johnny Chu - Chu Hoàng Anh] BAS-10 -->) · [CORE-FIRST](BIZCITY-CORE-FIRST-v1.md) (Lõi trước — bánh xe đóng góp; chỉ áp sau khi đã chọn xây trên OpenSilk <!-- [2026-12-12 10:19 PM Johnny Chu - Chu Hoàng Anh] CORE-FIRST-PHAM-VI -->) · [CAPABILITY-LEARNING](BIZCITY-CAPABILITY-LEARNING-v1.md) (sổ học năng lực — mỗi bước Lõi trước để lại bản ghi, 1.1.0; kèm phép đo khai thác lõi) <!-- [2026-12-06 08:05 PM Johnny Chu - Chu Hoàng Anh] CLL-01 --> <!-- [2026-12-06 10:05 PM Johnny Chu - Chu Hoàng Anh] CLL-01c — chủ duyệt --> · [TEMPLATE](BIZCITY-TEMPLATE-v1.md) (khuôn mẫu app, nháp) · [APP-LOCK](BIZCITY-APP-LOCK-v1.md) (khoá app sinh ra + khối `runner`, nháp) <!-- [2026-12-05 07:12 PM Johnny Chu - Chu Hoàng Anh] UAR-PR1 --> <!-- [2026-12-04 06:40 PM Johnny Chu - Chu Hoàng Anh] TPL-0.1 --> <!-- [2026-11-29 01:19 AM Johnny Chu - Chu Hoàng Anh] STD-CORE-FIRST --> | open-ketoan · open-cake | đạt (ketoan) |
| T2 | API nội bộ + kiểm đầu vào / đầu ra · bản đồ lỗi theo màn (chỉ đúng ô, danh sách chọn, nguồn gốc, luồng) | [API-PROFILE](BIZCITY-API-PROFILE-v1.md) · [FAILURE-MAP](BIZCITY-FAILURE-MAP-v1.md) (nháp) | open-ketoan `packages/platform/src/core/{http,errors,actions}.ts`, `bizcity_findings@1` · kiểm `tools/failure-check.mjs` | đạt (API) · nháp (bản đồ lỗi) <!-- [2026-11-25 05:18 PM Johnny Chu - Chu Hoàng Anh] STD-10 --> |
| T3 | Người dùng, user meta, vai, ma trận quyền, ma trận cài đặt (SSO nối sau); 1.2.0: đăng nhập, phiên, mời, đặt lại, quản trị người dùng / vai là action của lõi `core.auth.*` · `core.users.*` · `core.roles.*` | [USERS-ROLES](BIZCITY-USERS-ROLES-v1.md) · SSO: [IDENTITY](BIZCITY-IDENTITY-v1.md) | `@bizcity/platform` `core/{auth,roles,authz}` · open-cake `auth/` · kiểm `tools/users-check.mjs` | một phần <!-- [2026-11-25 10:34 AM Johnny Chu - Chu Hoàng Anh] USERS-1 --> <!-- [2026-12-04 09:14 PM Johnny Chu - Chu Hoàng Anh] USERS-1.2 --> <!-- [2026-12-05 06:20 PM Johnny Chu - Chu Hoàng Anh] USERS-1.2.1 — 1.2.1: bộ hãm dò mật khẩu, §16.5 cơ chế chuyển, §16.7 core.apikeys.* --> <!-- [2026-12-28 11:41 PM Johnny Chu - Chu Hoàng Anh] USERS-1.3 — 1.3.0: khoảng cho phép 30 giây của vé làm mới vừa được thay (chỉ vé truy cập), đăng xuất cả họ phiên --> |
| T4 | Bảo mật | [SECURITY](BIZCITY-SECURITY-v1.md) | open-ketoan R-SEC / R-TEN | đạt |
| T5 | Quan sát và truy lỗi (OpenTelemetry, Tempo, Loki, Grafana, Prometheus) · vòng phản hồi lỗi tới dev và người dùng | [OBSERVABILITY](BIZCITY-OBSERVABILITY-v1.md) · [FEEDBACK-LOOP](BIZCITY-FEEDBACK-LOOP-v1.md) (nháp) | open-ketoan `infrastructure/monitoring/`, nhật ký từ chối HT19 · `tools/loi.mjs`, skill `skills/tu-duy-nguoc` | đạt (quan sát) · nháp (vòng phản hồi) <!-- [2026-11-25 06:12 PM Johnny Chu - Chu Hoàng Anh] STD-11 --> |
| T5 | Gói truy vết một lỗi, không dữ liệu khách (bản nháp) | [TRACE-PACK](BIZCITY-TRACE-PACK-v1.md) | open-core ADR-0006 | tài liệu |
| T5 | Bảng chỉ số áp dụng: danh mục 59 chỉ số + quy tắc đo, không số giả, cổng bắt buộc fail-closed (bản nháp) <!-- [2026-12-05 02:58 PM Johnny Chu - Chu Hoàng Anh] SCOREBOARD-0.1 --> | [ADOPTION-SCOREBOARD](BIZCITY-ADOPTION-SCOREBOARD-v1.md) · chiến lược [Agent-Centric](../strategy/BIZCITY-AGENT-CENTRIC-STRATEGY.md) | opensilk-growth (bảng công khai) · kiểm `tools/scoreboard-check.mjs` | tài liệu + bộ kiểm |
| T6 | Bộ nhớ đệm, hàng đợi (Redis tuỳ chọn) | [CACHE](BIZCITY-CACHE-v1.md) | open-ketoan R-CACHE (chưa có Redis) | tài liệu |
| T7 | Kiểm thử, selfcheck, bằng chứng | [TESTING](BIZCITY-TESTING-v1.md) | open-ketoan `tests/conformance/` | đạt |
| T7 | Lượt kiểm chứng (Evidence Ledger) <!-- [2026-12-07 Johnny Chu - Chu Hoàng Anh] VR-01 --> | [VERIFICATION-RUN](BIZCITY-VERIFICATION-RUN-v1.md) | open-silk (ADR-0016, đang hiện thực) | nháp |
| T7 | Chất lượng mã, bánh cóc nợ kỹ thuật (Lean Code): mã mới đạt chuẩn, mã sửa không làm nợ tăng, tối ưu có số đo <!-- [2026-12-10 08:06 PM Johnny Chu - Chu Hoàng Anh] LCQ-01 --> | [CODE-QUALITY](BIZCITY-CODE-QUALITY-v1.md) | pilot open-ketoan · open-silk ([PHASE-005](../phases/PHASE-005-LEAN-CODE/README.md)) | nháp |
| T7 | OpenSilk Lint: lỗi đã hiểu thành luật máy kiểm, có danh bạ, vector, bánh cóc (bản nháp) <!-- [2026-12-14 10:18 PM Johnny Chu - Chu Hoàng Anh] LINT-01 --> | [LINT](BIZCITY-LINT-v1.md) | năm luật, cảnh báo, chưa chặn | SC-LINT-1…4 |
| T1 | Tri thức nghiệp vụ theo năng lực (Silk Thread): một tệp chỉ dẫn tới đặc tả, mã, test, bằng chứng; còn mở Q-SILK-3 <!-- [2026-12-13 04:59 PM Johnny Chu - Chu Hoàng Anh] MAT-11 --> | [SILK-THREAD](BIZCITY-SILK-THREAD-v1.md) | pilot open-ketoan | nháp |
| T1 | Open Neuralese: chuẩn ngữ nghĩa mở để agent tìm, hiểu, dùng lại, kiểm chứng, phát triển tri thức (bảy loại tài sản: có `business-silk`, `function`; một phần `contract`), sổ cái chuẩn + chỉ mục dẫn xuất, phép chiếu theo ngân sách token, khối mô tả tuỳ chọn trong `.silk.md` <!-- [2026-12-15 05:52 PM Johnny Chu - Chu Hoàng Anh] MAT-15 ON-POS --> <!-- [2026-12-15 03:20 PM Johnny Chu - Chu Hoàng Anh] MAT-14 --> | [OPEN-NEURALESE](OPEN-NEURALESE-v1.md) | chạy thử 11 sợi open-ketoan | nháp |
| T7 | Sự kiện cộng đồng + manifest ký của Open BA (tên cũ Open Library): sự kiện chỉ thêm có khoá, tự khai không là verified, snapshot kiểm bằng khoá tin cậy lưu ngoài <!-- [2026-12-11 01:12 PM Johnny Chu - Chu Hoàng Anh] LCL-C01 --> | [LIBRARY-ACTIVITY](BIZCITY-LIBRARY-ACTIVITY-v1.md) · [ADR-0004](../adr/ADR-0004-cpt-la-projection-so-su-kien-rieng.md) | bizcity-platform (hợp đồng + bộ kiểm; chưa bên phát / nhận) | nháp |
| T8 | Phiên bản, migration SQL, sao lưu, nâng cấp, phát hành | [RELEASE](BIZCITY-RELEASE-v1.md) | open-ketoan R-REL / R-DB / R-BAK | một phần |
| T9 | Giao diện React (model · view · controller), ui-kit, mockup · **một giao diện cho mọi app** | [WEB](BIZCITY-WEB-v1.md) · [UX](BIZCITY-UX-v1.md) <!-- [2026-11-28 06:49 PM Johnny Chu - Chu Hoàng Anh] NC-005 --> | open-cake R-WEB-1..15 · open-ketoan `packages/ui-kit` | một phần |
| T9 | Đa ngôn ngữ: lõi giữ bộ dịch, phân hệ chỉ khai chữ (bản nháp) <!-- [2026-12-14 08:35 PM Johnny Chu - Chu Hoàng Anh] I18N-01 --> | [I18N](BIZCITY-I18N-v1.md) | open-silk KHUNG-I18N-1…3 | SC-I18N-1…3 |
| T10 | Một bản mã, nhiều CSDL: registry site, định tuyến, cấp site | [MULTISITE](BIZCITY-MULTISITE-v1.md) | open-ketoan `packages/platform/src/db/site-*.ts` | một phần |
| T11 | Hub, 1API, khoá, open-setup, bizcity-web | [HUB](BIZCITY-HUB-v1.md) | bizcity-llm-router · bizcity-open-setup · bizcity-web | một phần |
| T12 | Tri thức và agent (MCP, Twin Brain) | [KNOWLEDGE](BIZCITY-KNOWLEDGE-v1.md) · [MCP](BIZCITY-MCP-v1.md) | open-ketoan `/mcp` | một phần |
| T13 | Nghiệm thu, bảng việc, rà soát, bàn giao — "đã kiểm lại chưa, đạt chưa" | [DELIVERY](BIZCITY-DELIVERY-v1.md) | open-ketoan `docs/nghiem-thu/`, `BANG-VIEC.md`, `docs/reviews/`, `BAN-GIAO.md` · kiểm `tools/delivery-check.mjs` | một phần <!-- [2026-11-25 01:39 PM Johnny Chu - Chu Hoàng Anh] STD-8 --> |
| T13 | Trách nhiệm nghiệp vụ và chốt ngày: điểm BA-13, phép đếm một ngày, bảng bước (bản nháp) <!-- [2026-12-21 09:52 PM Johnny Chu - Chu Hoàng Anh] BA-13 — chuẩn nháp --> | [ACCOUNTABILITY](BIZCITY-ACCOUNTABILITY-v1.md) | open-silk Workspace Framework (ADR-0024) · kiểm `tools/accountability-check.mjs` | nháp |

Báo cáo kiểm theo [`bizcity_conformance_report@1`](BIZCITY-CONFORMANCE-REPORT-v1.md).

## 3b. Hợp đồng nền (bản chủ ở đây từ 2026-11-28)
<!-- [2026-11-28 02:55 PM Johnny Chu - Chu Hoàng Anh] D1 — hợp đồng nền dời từ open-ketoan + hai chuẩn mới (NC-004 §10, Q-PIL-10) -->

Dời nguyên văn từ open-ketoan `docs/contracts/` @ `4e5cbc8` (đợt D1, D2), giữ mã luật gốc; open-ketoan giữ bản chép có dòng "Bản chủ" cho bộ kiểm tới C6 (R-FLOW, open-ketoan #755) — sửa ở đây trước. Mã hiện thực ở open-core `@bizcity/platform`. Đợt D2 (MASTER-DATA, ITEM-MASTER, MODULE, EXTENSION, FINDINGS, REMEDY, POLICY, DATA) đã dời <!-- [2026-11-28 03:35 PM Johnny Chu - Chu Hoàng Anh] D2 -->; xét sau (LIBRARY, CONNECTOR, DOMAIN, MODULES) theo [NC-004](../research/NC-004-TRU-COT-XUYEN-DOANH-NGHIEP.md) §10.

| Chuẩn | Giữ | Trụ |
|---|---|---|
| [DOCUMENT](BIZCITY-DOCUMENT-v1.md) | chứng từ dùng chung: bốn bảng, `doc_ref`, phiên bản, liên kết, đánh số, in, ký | P-5 |
| [LINEAGE](BIZCITY-LINEAGE-v1.md) | nguồn gốc dữ liệu / chuỗi chứng từ | P-5 |
| [WORKFLOW](BIZCITY-WORKFLOW-v1.md) | **mới** — workflow YAML của chứng từ (`bizcity_document_workflow@1`) | P-6 |
| [ACTION](BIZCITY-ACTION-v1.md) | một action ⇒ REST + MCP + React + sự kiện (`defineAction`, `ctx`) | T-1 |
| [API](BIZCITY-API-v1.md) | phong bì API, `Idempotency-Key`, SSO `sub` | T-1 |
| [ERRORS](BIZCITY-ERRORS-v1.md) | danh mục mã lỗi chung `bizcity_errors@1` | T-1 |
| [MCP](BIZCITY-MCP-v1.md) | MCP STD-MCP-1..10, `confirm_token`, ghi chỉ tạo nháp | T-2 |
| [HUB-SETUP](BIZCITY-HUB-SETUP-v1.md) | **mới** — bốn bước kết nối open-hub (`bizcity_hub_setup@1`) | T-3 |
| [EVENT](BIZCITY-EVENT-v1.md) | khuôn sự kiện, outbox | T-8 |
| [SYNC](BIZCITY-SYNC-v1.md) | **mới** (0.1 nháp) — giao nhận giữa các bản cài: phong bì, băm, chữ ký, điểm nhận + sổ nhận chống trùng, biên nhận giao nhận ≠ biên nhận nghiệp vụ, phân lớp lỗi (`bizcity_sync@1`; feed / con trỏ / đối soát ở 0.2) <!-- [2026-11-30 07:15 PM Johnny Chu - Chu Hoàng Anh] SYNC-1 --> | T-8 |
| [EVIDENCE](BIZCITY-EVIDENCE-v1.md) | bằng chứng, `audit_logs` chuỗi băm, xuất bằng chứng | T-7 |
| [AUTHORIZATION](BIZCITY-AUTHORIZATION-v1.md) | phân quyền: quyền, vai, phạm vi | P-7 |
| [SETTINGS-MATRIX](BIZCITY-SETTINGS-MATRIX-v1.md) | `bizcity_settings@1`: lớp A / B / C, thang phạm vi (Q-PIL-6) | P-8 |
| [SECRETS](BIZCITY-SECRETS-v1.md) | bí mật mã hoá theo đơn vị (`platform.secrets`) | T-9 |
| [SITE-PROVISIONING](BIZCITY-SITE-PROVISIONING-v1.md) | `/_sites/v1` cho open-setup (Q-CORE-5); từ 1.1.0 mọi xưởng (Kế Toán, OpenVibe…) — `capabilities`, `productInput`, `export` <!-- [2026-12-11 08:09 PM Johnny Chu - Chu Hoàng Anh] W005-1 — nhiều xưởng một hợp đồng (open-setup PHASE-005 §3): capabilities, productInput, export; thêm, không đổi cái cũ -->; từ 1.2.0 `restore` nhận `discardNewer` <!-- [2026-12-13 09:10 PM Johnny Chu - Chu Hoàng Anh] REL-0.6.0-API — restore nhận discardNewer; thêm, không đổi cái cũ --> | T10 |
| [LIST](BIZCITY-LIST-v1.md) | **mới** — danh sách dữ liệu chung: lọc `f.<cột>.<phép>`, tìm, sắp xếp, con trỏ, xuất CSV / XLSX, bộ lọc đã lưu (`bizcity_list@1`) <!-- [2026-11-28 06:32 PM Johnny Chu - Chu Hoàng Anh] STD-LIST-1 --> | T2, T9 |
| [I18N](BIZCITY-I18N-v1.md) | **mới, nháp** — đa ngôn ngữ kế thừa từ lõi: ma trận trách nhiệm, bất biến, SelfCheck, bánh cóc, bảng điểm (`bizcity_i18n@1`) <!-- [2026-12-14 08:35 PM Johnny Chu - Chu Hoàng Anh] I18N-01 --> | T9 |
| [LINT](BIZCITY-LINT-v1.md) | **mới, nháp** — luật LINT-001…005, vòng đời, ngoại lệ, lớp semantic tắt mặc định, bảng điểm (`bizcity_lint@1`) <!-- [2026-12-14 10:18 PM Johnny Chu - Chu Hoàng Anh] LINT-01 --> | T7 |
| [MASTER-DATA](BIZCITY-MASTER-DATA-v1.md) | danh mục cho phân hệ / plugin: đối tượng, chi nhánh, kho, changefeed <!-- [2026-11-28 03:35 PM Johnny Chu - Chu Hoàng Anh] D2 --> | P-1, P-4 |
| [ITEM-MASTER](BIZCITY-ITEM-MASTER-v1.md) | `item_id` bất biến, mã có phiên bản, phân loại theo ngày  | P-1 |
| [ITEM-LIFECYCLE](BIZCITY-ITEM-LIFECYCLE-v1.md) | **mới** — Universal Item Framework: loại vật phẩm khai báo, sổ năng lực, **sáu vòng đời vàng** (hàng hoá, dịch vụ, vật tư, nguyên vật liệu, CCDC, TSCĐ) — thước đo cho open-silk và open-ketoan (`bizcity_item_lifecycle@1` 1.0.0, chấp nhận <!-- [2026-12-05 07:09 PM Johnny Chu - Chu Hoàng Anh] UIF-3 — chủ duyệt văn bản 2026-12-05 -->; kiểm `tools/item-lifecycle-check.mjs`) <!-- [2026-12-05 06:55 PM Johnny Chu - Chu Hoàng Anh] UIF-1 --> | P-1 |
| [MODULE](BIZCITY-MODULE-v1.md) | manifest module `bizcity.module.json`, `defineModule`  | T1 |
| [EXTENSION](BIZCITY-EXTENSION-v1.md) | điểm mở rộng: màn, menu, hook  | T1 |
| [FINDINGS](BIZCITY-FINDINGS-v1.md) | thư viện phát hiện hai cổng kiểm (bàn điều tra)  | T-6 |
| [REMEDY](BIZCITY-REMEDY-v1.md) | phương án khắc phục có cấu trúc  | T-6 |
| [POLICY](BIZCITY-POLICY-v1.md) | chính sách nghiệp vụ cho nguồn ngoài: lấy, tính, gửi tham chiếu  | axes |
| [DATA](BIZCITY-DATA-v1.md) | hợp đồng dữ liệu  | axes |

## 4. Repo mới bắt đầu thế nào (MRP, HRM, …)

1. Đọc [ARCHITECTURE](../ARCHITECTURE.md) §3 để biết app mình **làm chủ trục nào** và **dùng trục nào**. Chưa trả lời được thì chưa viết mã.
2. Viết `bizcity.app.json` ([SPINE](BIZCITY-SPINE-v1.md) §5), chạy `node tools/spine-check.mjs --manifest bizcity.app.json`.
3. Dựng khuôn repo theo [APP-SKELETON](BIZCITY-APP-SKELETON-v1.md) §2; `docs/canon/README.md` trỏ về tệp này.
4. Người dùng và quyền theo [USERS-ROLES](BIZCITY-USERS-ROLES-v1.md); API theo [API-PROFILE](BIZCITY-API-PROFILE-v1.md); màn theo [WEB](BIZCITY-WEB-v1.md).
5. Chạy `node tools/standard-check.mjs --repo .`; chỗ chưa đạt ghi thành nợ ở `docs/NO-CHUAN-NEN.md` (`tools/no-chuan.mjs`, R-STD-9) <!-- [2026-11-25 01:16 PM Johnny Chu - Chu Hoàng Anh] STD-5 --> — mức tối thiểu để được liệt kê trên bizcity.vn là **S1** (§5).
6. Thử đăng nhập một lần và gọi Hub trên máy bằng [`tools/hub-local`](../../tools/hub-local/README.md).

## 5. Mức tuân thủ của một repo

| Mức | Nghĩa | Kiểm |
|---|---|---|
| **S0** | có manifest hợp lệ | SC-SPINE-1 |
| **S1** | S0 + trỏ canon và bản đồ chuẩn đúng, có khuôn tài liệu tối thiểu | SC-STD-1, SC-STD-2 |
| **S2** | S1 + chạy được bộ kiểm của chính repo (selfcheck hoặc test) trong CI | SC-STD-3 |
| **S3** | S2 + qua lane CONTRACT (hộp đen) cho các hợp đồng đã khai | SC-SPINE-4.., SC-IDENT-* |

Mức C0–C3 của [SPINE](BIZCITY-SPINE-v1.md) đo **dữ liệu trên dây**; mức S đo **khuôn repo**. Hai thang độc lập.

## 6. Quyết định của chủ dự án (2026-11-25)

<!-- [2026-11-25 10:30 AM Johnny Chu - Chu Hoàng Anh] STD-4 — chủ duyệt 2026-11-25 -->

Cả tám đề xuất được duyệt nguyên văn.

| Mã | Câu hỏi | Quyết định |
|---|---|---|
| Q-STD-1 | "tenant" đang mang bốn nghĩa (site, đơn vị trong site, blog, pháp nhân) | tách hai từ: **site** = doanh nghiệp thuê (slug, mỗi app một CSDL) · **tenant** = đơn vị / pháp nhân / sổ bên trong site. Áp vào [MULTISITE](BIZCITY-MULTISITE-v1.md) §1; chuẩn spine đổi theo bằng ADR riêng |
| Q-STD-2 | Ba khuôn slug khác nhau (registry, spine, bizcity-web) | một khuôn `^[a-z][a-z0-9-]{2,29}$` (khuôn của registry đang chạy); schema spine đổi cùng ADR ở Q-STD-1 |
| Q-STD-3 | Hai cách đếm trụ cột ở open-ketoan (11 và 17) | hệ dùng cách chia ở tệp này (4 trục + 12 trụ cột; thêm T13 nghiệm thu · bàn giao ngày 2026-11-25 theo chỉ đạo của chủ <!-- [2026-11-25 01:39 PM Johnny Chu - Chu Hoàng Anh] STD-8 -->); hai bảng của open-ketoan là chi tiết của riêng Core kế toán |
| Q-USER-1 | Quyền trong vé SSO thay ma trận cục bộ hay chỉ là trần? | **trần**: quyền hiệu lực = ma trận cục bộ ∩ quyền trong vé; từ chối cục bộ luôn thắng. Áp vào [USERS-ROLES](BIZCITY-USERS-ROLES-v1.md) §4 (R-USER-12) và [IDENTITY](BIZCITY-IDENTITY-v1.md) 1.1.0 (R-IDENT-4) |
| Q-USER-2 | Người dùng tạo tại app (không qua WordPress) mang `sub` dạng gì? | **không mang `sub`** (`external_sub` trống) cho tới lần đăng nhập SSO đầu tiên có email khớp — đúng cách open-ketoan đang chạy; không thêm dạng mới |
| Q-API-1 | Phân trang con trỏ chưa có chuẩn | con trỏ `<thời điểm ISO>\|<id>` như `bizcity_sync@1`, mã hoá base64url |
| Q-CACHE-1 | Có đưa Redis vào bản cài mặc định không? | không; giữ tuỳ chọn, chỉ thêm khi chạy ≥ 2 bản API |
| Q-REL-1 | Kênh phát hành gói nền | giữ GitHub Release (.tgz) cho tới khi có tổ chức npm `@bizcity` |

## 7. Đổi chuẩn

PR vào repo này: sửa tệp chuẩn + `standards.json` + CHANGELOG, chạy `node tools/standard-check.mjs` (tự kiểm sổ chuẩn) ĐẠT. Câu hỏi mới ghi vào §6 với mã `Q-<chủ đề>-<số>` kèm đề xuất; chỉ thành luật khi chủ duyệt. Thêm trục dữ liệu hoặc trụ cột mới cần ADR và ít nhất hai app cần (R-PLAT-3). Phá tương thích: tệp `-v2`, chạy song song ≥ 2 bản phát hành hoặc 6 tháng (VER-3 của open-ketoan `docs/standard/VERSIONING.md`).
