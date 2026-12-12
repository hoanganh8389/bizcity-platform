# AGENTS.md — bizcity-platform

<!-- [2026-11-24 03:10 PM Johnny Chu - Chu Hoàng Anh] PLATFORM-SPLIT — luật cho người và agent làm trên gói nền dùng chung. -->

<!-- [2026-11-27 11:03 PM Johnny Chu - Chu Hoàng Anh] NC-003 — chủ chốt Q-CORE-1…4: ba vai, ba repo; repo này là open-platform -->
## Vai của repo này: open-platform (luật)

Ba vai nền (canon R-CANON-17, [NC-003](docs/research/NC-003-TACH-OPEN-CORE.md)):

| Vai | Repo | Giữ |
|---|---|---|
| **open-platform** | **repo này** | chuẩn `docs/standard/BIZCITY-*`, `standards.json`, schema hợp đồng nền máy đọc, bộ kiểm (`tools/standard-check.mjs`, `spine-check`, conformance), `docs/research/NC-*`, skills, templates |
| **open-core** | `open-core` | mã lõi `@bizcity/*` (kernel, contracts nền, server, web-shell, ui-kit, action-client, module-sdk, cli), semver chung |
| **open-setup** | `bizcity-open-setup` | registry Workspace × app, cấp instance qua `bizcity_site_provisioning@1`, ghi `core_version` |

- **Một chiều phụ thuộc:** canon open-hub → open-platform quy định → open-core hiện thực và phải qua bộ kiểm ở đây → app = open-core + module → open-setup dựng instance.
- <!-- [2026-11-27 11:31 PM Johnny Chu - Chu Hoàng Anh] NC-003 C2 --> **Mã lõi đã dời sang [open-core](https://github.com/hoanganh8389/open-core)** (C2, giữ lịch sử, 0.3.0). Repo này **không còn mã chạy**: sửa lõi = PR vào open-core. Ở đây chỉ còn chuẩn, `schema/` (hợp đồng nền máy đọc, trước ở `packages/contracts/schema`), `tools/`, nghiên cứu. Kiểm: `npm test`.
- Luật R-PLAT-1…5 dưới đây là luật của **mã lõi** — áp ở open-core (AGENTS của open-core chép nguyên mã luật); R-PLAT-6, R-PLAT-7 (chuẩn, spine) áp ở repo này.
- <!-- [2026-11-28 12:24 AM Johnny Chu - Chu Hoàng Anh] NC-004 — trụ cột xuyên doanh nghiệp, open-core bảo đảm (canon R-CANON-18) --> Trụ cột xuyên doanh nghiệp: [NC-004](docs/research/NC-004-TRU-COT-XUYEN-DOANH-NGHIEP.md) — đổi spine (1.2: `qty` nhỏ nhất, `site` / `tenant`, `doc_ref`) theo R-PLAT-6; chuẩn DOCUMENT / WORKFLOW / MCP / SECRETS / HUB 1.1 dời văn bản từ open-ketoan, giữ mã luật gốc (R-PLAT-7).
- Đổi chuẩn ⇒ PR ở đây **trước**; open-core hiện thực sau, ghi mức đạt bằng bộ kiểm (không ghi "đạt" khi chưa có phép kiểm).

Đọc: [README](README.md) → [kế hoạch tách](docs/canon/KE-HOACH-GOI-CHUNG-BIZCITY-PLATFORM.md) → [canon chung](docs/canon/README.md) (dời về đây 2026-12-05) <!-- [2026-12-05 03:14 PM Johnny Chu - Chu Hoàng Anh] CANON-HOME-2 -->.

- **R-PLAT-1** không import gói nghiệp vụ (`@ketoan/*`, `@cake/*`); không chuỗi nghiệp vụ cứng (`ketoan`, `crm`) — đọc từ cấu hình app.
- **R-PLAT-2** app gắn nghiệp vụ qua cổng đăng ký (`registerLedgerSubmitter`, `registerTouchSubmitter`, `registerCapabilities`, `registerErrorReasons`, `registerRoles`, `registerApiScopes`, `registerModulePermissions`; migration: `sources` + `hooks`) <!-- [2026-11-24 06:20 PM Johnny Chu - Chu Hoàng Anh] P2b-3 -->.
- **R-PLAT-3** thêm vào đây chỉ khi ≥ 2 app cần hoặc là hạ tầng chung theo canon; ADR ở `docs/adr/`.
- **R-PLAT-4** mọi thay đổi: dấu R-SIG `[YYYY-MM-DD HH:MM AM/PM Johnny Chu - Chu Hoàng Anh] <CODE> — …` theo giờ máy (**không** tên agent / model), mức K0–K3, CHANGELOG, test ma trận open-ketoan + open-cake.
- **R-PLAT-5** không thêm phụ thuộc khi chưa có lý do trong ADR.
- Chỉ qua PR; không đẩy thẳng `main` khi đã có mã.
- **R-PLAT-6** đổi `docs/standard/BIZCITY-SPINE-v1.md` ⇒ đổi cùng PR: schema `schema/spine/`, vector, `tools/spine-check.mjs`; chạy `node tools/spine-check.mjs` phải ĐẠT. Thêm trục mới cần ADR (chuẩn §7). Đổi `tools/spine-contract.mjs` ⇒ chạy lại vào một bản open-ketoan thử (CSDL có chữ "test"), **không bao giờ** `--allow-write` vào bản cài thật. <!-- [2026-11-24 08:40 PM Johnny Chu - Chu Hoàng Anh] SPINE-4 --> <!-- [2026-11-24 05:08 PM Johnny Chu - Chu Hoàng Anh] SPINE-1 -->
- **R-PLAT-7** thêm / đổi tệp chuẩn ở `docs/standard/` ⇒ cùng PR: `standards.json`, bản đồ `docs/standard/README.md`, CHANGELOG; `node tools/standard-check.mjs` phải ĐẠT. **Không đặt lại mã luật** đã có ở repo gốc (R-API-*, R-SEC-*, R-LOG-*, R-OBS-*…): chuẩn nền dẫn lại mã gốc, mã mới dùng tiền tố `R-STD-*` / `R-USER-*` / `R-WEBARCH-*`. Không ghi mức "đạt" khi chưa có phép kiểm chạy được. <!-- [2026-11-24 11:48 PM Johnny Chu - Chu Hoàng Anh] STD-1 -->

<!-- bizcity:loi-truoc@1 — khối chung do bizcity-platform phát (bizcity_core_first@1 1.3, bizcity_capability_learning@1, bizcity_code_quality@1 §10). Sửa ở bizcity-platform/templates/loi-truoc/AGENTS-khoi.md; đồng bộ vào repo bằng `node ../bizcity-platform/tools/agents-block.mjs --repo . --write` (không sửa tay trong khối); SC-STD-4 kiểm dấu này. -->
## Lõi trước — bánh xe đóng góp

Làm app thì lõi lớn lên: tối ưu open-ketoan, open-cake, open-kiot… là đồng thời hoàn thiện lõi **open-silk** (tên cũ open-core); app làm sau hưởng toàn bộ thành quả.

```text
① App phát triển (nghiệp vụ mới) ─► ② Phát hiện năng lực chung ─► ③ Rút lên lõi (test · release) ─► ④ App dùng lại, xoá bản trùng ─┐
        ▲                                                                                                                      │
        └──────────────────────────────── app sau viết ít hơn ◄────────────────────────────────────────────────────────────────┘
```

1. **Trước khi viết thứ phổ thông** (danh sách, form, nhập / xuất, cài đặt, meta, quyền, chứng từ, sự kiện, đồng bộ, thông báo, báo cáo, CLI…): tra lõi, ca học năng lực và sổ lỗi — `node open-silk/tools/tim-loi.mjs <từ khoá>` (action, export + đường import, CHANGELOG; gõ tiếng Việt được), ca ở `bizcity-platform/docs/learning/cases/`, bài học ở `open-silk/docs/LOI-DA-GAP.md`; ứng viên đã dò ở `open-silk/docs/scoreboard/UNG-VIEN-LOI.md`. (`bizcity doctor --tim` sẽ gói `tim-loi` khi có gói CLI lõi.) Lõi có ⇒ **dùng**, không viết lại.
2. **Lõi chưa có ⇒ chọn đúng một đường**, ghi vào ô **"Lõi hay app?"** của mẫu PR:
   - **A — đề xuất vào lõi:** *năng lực* mới khi ≥ 2 app cần, hoặc hạ tầng chung; *bất biến / enforcement* trong vùng tin cậy khi có ADR trả lời đủ bảy câu Core Admission (LDT §3.1), dù mới một app phát hiện. A là **đề xuất**: chỉ sửa lõi khi ca đã được duyệt; mở PR ở open-silk (nhãn `rut-len-loi`), app dùng chế độ `core-dev` (`bizcity dev link-core`) trong lúc chờ bản phát hành.
   - **B — ứng viên lõi:** mới một app cần nhưng rõ là phổ thông ⇒ viết trong `src/core-candidate/`, đầu tệp `@bizcity-core-candidate <mô tả>`, không chuỗi nghiệp vụ cứng — để rút lên được nguyên tệp.
   - **C — nghiệp vụ:** chỉ app này có nghĩa ⇒ viết ở app như thường.
3. **Ghi lại để app sau không phải làm lại** (sổ học năng lực; lõi dò ứng viên bằng `open-silk/tools/ung-vien-loi.mjs`):
   - PR chọn A / B / C hoặc chạm thư mục lõi ⇒ điền đủ các dòng CLL trong ô "Lõi hay app?" của mẫu PR (đã tra gì, lõi có đổi không — `yes` / `no` / `unknown`, không đoán `no`); repo đã có biên nhận work item thì ghi thêm mảnh `capability_learning`.
   - Gặp **tín hiệu học** — làm trùng thứ đã có, không tìm ra năng lực, thiếu nền tảng / điểm mở rộng, nghiệp vụ dùng chung, cách làm đáng dùng lại (kể cả khi việc thành công), thiếu kiểm chứng, cần sửa lõi ⇒ ghi một quan sát `docs/learning/obs-<NNNN>.json` theo schema `bizcity-platform/schema/capability-learning/`.
   - **Không** ghi cho thao tác nhỏ; sửa lỗi thuần đi sổ lỗi (Failure Ledger), có cả hai thì liên kết. Agent **không** tự phân loại chính thức, không tự duyệt, không tự cấp mã ca, không giả bằng chứng (SKIP / UNKNOWN không phải PASS).
4. **Rút lên lõi** có test chạy thật, CHANGELOG lõi ghi app nguồn ⇒ **app xoá bản riêng** khi lên bản lõi kế tiếp (codemod `open-silk/tools/doi-nguon/` nếu đổi đường import), ghi tệp đã xoá vào dòng "Dùng lại / dọn bản trùng" của PR.
5. **Thư viện trước — mỗi PR làm thư viện giàu thêm** (`bizcity_code_quality@1` §10; bizcity-platform PHASE-005 · 30):
   - **Việc nghiệp vụ mới (app mới hoặc lát mới): BUSINESS-SPEC → CAPABILITY-MAP trước code.** Người nghiệp vụ ghi docs/BUSINESS-SPEC.md bằng ví dụ có số; agent lập docs/CAPABILITY-MAP.md (repo chưa có hai tệp này ⇒ tạo từ bộ mẫu Starter khi làm việc nghiệp vụ mới đầu tiên): mỗi năng lực một dòng — câu tra VI / EN, bản lõi ghim, kết quả, quyết định REUSE / ADAPT / A / B / C, lý do; không còn dòng "chưa quyết" khi mở PR code. Tra theo ý định đúng bản ghim: `node ../bizcity-platform/tools/library-agent.mjs search "<ý định>" --release <bản ghim>`; báo `INDEX_STALE` ⇒ kiểm source tại tag, không dùng kết quả bản cũ; tra trượt ⇒ ghi câu tra để đưa vào ca đánh giá của thư viện. Bộ mẫu: `bizcity-platform/templates/business-app-starter/` (kit: `node tools/opensilk.mjs starter`). <!-- [2026-12-11 11:47 PM Johnny Chu - Chu Hoàng Anh] PHASE-006 — BAS-07: Starter vào khối chung cho mọi repo -->
   - **Bằng chứng nghiệm thu ghi bằng Evidence Ledger của lõi:** `npx bizcity-evidence run --kind acceptance -- <lệnh test>` (`@bizcity/testing`, ADR-0016) — không tự viết bộ ghi lượt; run_id dán vào ACCEPTANCE / PR. <!-- [2026-12-11 11:47 PM Johnny Chu - Chu Hoàng Anh] PHASE-006 — BAS-07: pilot đã lỡ viết trùng (obs-0004) -->
   - **Tra trước khi viết** symbol dùng lại được (hàm, kiểu, action, sự kiện, hook, component): tra theo **phiên bản lõi đang ghim** (không phải bản mới nhất), bằng tên, từ đồng nghĩa Việt / Anh và năng lực — vd "mã serial", "định danh từng chiếc", "IMEI". Lệnh: `node ../bizcity-platform/tools/symbol-inventory.mjs find "<từ khoá>" --repo open-silk --release <bản ghim>` (thư viện công khai, so không dấu; trang đọc: bizcity.vn/developers/; skill `library-first`). Ghi câu tra, kết quả, quyết định (dùng lại / mở rộng / mới A · B · C) vào dòng **"Tra thư viện"** của mẫu PR. Không thấy ≠ không có: ghi phạm vi đã tra (thư viện chỉ có API công khai — tra thêm `git grep` lõi ở đúng tag). **Dán biên nhận vào PR:** `node ../bizcity-platform/tools/library-agent.mjs search "<ý định>" --release <bản ghim> --receipt` in một dòng chạy lại được; dán vào mục "Tra thư viện", kể cả khi ra `NOT_FOUND`. Câu tra nêu ý định, không chứa dữ liệu khách. <!-- [2026-12-12 04:46 PM Johnny Chu - Chu Hoàng Anh] MAT-07b — đợt thử biên nhận, chỉ nhắc (Q-MAT-3) -->
   - **Mã và tri thức cùng một PR:** symbol mới hoặc đổi hợp đồng ⇒ TSDoc / JSDoc nói trách nhiệm, vai trò (16 nhóm FND … ADP), đầu vào / đầu ra / lỗi / tác động (đọc, ghi, sự kiện, I/O); đổi hành vi ⇒ ghi lý do và mức tương thích. Không chép tài liệu máy sinh về mã nguồn; không tách hàm vụn để đẹp số.
   - **Giữ lịch sử, ghi công thật:** đổi tên / dời / gộp / tách ⇒ ghi ánh xạ cũ → mới trong PR; không xoá export gọi động chỉ vì không thấy nơi gọi. Công lao theo bằng chứng (PR, review, đặc tả nghiệp vụ, test, oracle) — người góp nghiệp vụ không viết mã vẫn được ghi; không suy tác giả từ `git blame`; **không** ghi tên agent / model ở bất cứ đâu (R-NO-AI-ATTRIBUTION, R-SIG).
   - **Chưa biết thì ghi `UNKNOWN`** — không bịa phiên bản, tác giả, test, "API công khai" hay bất biến nghiệp vụ. Không lộ dữ liệu khách, email, bí mật.
   - Repo có `bizcity.code-quality.json` ⇒ trước PR chạy `node ../bizcity-platform/tools/code-quality-check.mjs check --repo .`; nợ mới / nợ tăng không qua (R-STD-LCQ-1, 2).

Sổ học năng lực chỉ áp cho repo dùng lõi open-silk. App PHP / WordPress (plugin `bizcity-*`): "lõi" = hợp đồng + vector chung ở bizcity-platform và PHP SDK chung; cùng bốn bước, không ghi CLL.
Giữ chỗ việc ở lõi: `open-silk/docs/phases/CLAIMS.md` · chia lane: `open-silk/docs/phases/LANES.md` · chuẩn: [`bizcity_core_first@1`](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/standard/BIZCITY-CORE-FIRST-v1.md) · [`bizcity_capability_learning@1`](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/standard/BIZCITY-CAPABILITY-LEARNING-v1.md).
<!-- /bizcity:loi-truoc -->
