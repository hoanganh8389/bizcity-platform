# PHASE-004 — Capability Learning Ledger: làm app nào cũng để lại tài sản dùng lại được

<!-- [2026-12-06 07:50 PM Johnny Chu - Chu Hoàng Anh] CLL-00 — phase xuyên repo thứ tư: chủ giao đặc tả CLL 0.1 (2026-12-06), duyệt bốn quyết định Q-CLL-1…4 theo đề xuất của báo cáo kiểm kê. -->

> **Áp dụng cho:** bizcity-platform (chuẩn, schema, bộ kiểm, chỉ mục, mẫu) · open-silk (tra năng lực, công cụ dò ứng viên, rút lên lõi) · open-ketoan · open-cake · open-kiot (ca thử thật)
> **Trạng thái:** ◐ — CLL-00 xong ([20-KIEM-KE-CLL-00](20-KIEM-KE-CLL-00.md)); bốn quyết định Q-CLL-1…4 chốt 2026-12-06; CLL-01…04 ✔ ([`bizcity_capability_learning@1`](../../standard/BIZCITY-CAPABILITY-LEARNING-v1.md) **1.0.0 chấp nhận** 2026-12-06, Core First 1.2); còn CLL-05…08 <!-- [2026-12-06 10:05 PM Johnny Chu - Chu Hoàng Anh] CLL-01c -->.
> **Nguồn yêu cầu:** `BIZCITY-CLL-IMPLEMENTATION-SPEC.md` v0.1 (đề xuất của chủ, 2026-12-06; không chép vào repo). Tên schema, mã chỉ số, mã nghiệm thu `CLL-ATxx` trong đặc tả là đề xuất; chỉ thành chuẩn khi có tệp chuẩn trên `main` và phép kiểm chạy được.

## 0. Một câu

**Failure Ledger giúp hệ ít sai; Capability Learning giúp hệ ít phải làm lại.** Mỗi lần làm app mà thấy năng lực thiếu, mã trùng, điểm mở rộng bất tiện, cách làm đáng dùng lại hay nhu cầu sửa lõi thì để lại một dấu vết có cấu trúc, được phân loại, có người quyết và theo tới khi tài sản được dùng lại thật (hoặc có quyết định giữ ngoài lõi).

Không thêm dịch vụ, bảng, gói, kho chạy nền hay registry thứ hai: Markdown / JSON trong Git + một bộ kiểm không phụ thuộc gói ngoài, như Failure Ledger (PHASE-003).

## 1. Quyết định đã chốt (2026-12-06 — Q-CLL-1…7)

| Mã | Câu hỏi | Quyết định |
|---|---|---|
| Q-CLL-1 | CLL là trụ cột T14 riêng hay nằm trong trụ cột đang có? | **Nằm trong T1**, cạnh [`bizcity_core_first@1`](../../standard/BIZCITY-CORE-FIRST-v1.md): CLL là phần mở rộng của bánh xe Lõi trước (bước ② "phát hiện" và ④ "dùng lại" có bản ghi). Không lập trụ cột mới (chuẩn §7 đòi ADR + ≥ 2 app). |
| Q-CLL-2 | Bản ghi theo việc là tệp observation riêng hay một mảnh của biên nhận work item? | **Mảnh `capability_learning` trong biên nhận work item** (LDT §6.3, chỗ đặt chốt ở LDT §16.2.2: `docs/receipts/<work-item>.json`), cạnh mảnh `failure_ledger`. Mảnh ghi: đã tra gì, đường A / B / C, `core_change` yes / no / unknown, tài sản dùng lại, hoặc N/A kèm lý do. **Tệp observation riêng chỉ khi có tín hiệu học thật**; mảnh trỏ sang nó. Một bộ kiểm cho cả hai, trả luôn nợ "công cụ biên nhận" của LDT §16.2.2. |
| Q-CLL-3 | Ký hiệu phân loại, mức trưởng thành, mã phase | Phân loại **`CAP-1…CAP-8`** (thay C01–C08 của đặc tả, vì trùng mắt với mức C0–C3 của SPINE). **Không thêm thang mức riêng**: thứ tự của `status` (observed → triaged → decided → verified → published → reused → institutionalized) chính là mức; tránh cả `L-NNN` (mã bài học LOI-DA-GAP) lẫn `M1…M5` (mức trưởng thành của `kiem-loi-da-gap`). Phase **PHASE-004**, gói việc **CLL-00…08**; mã ca khác khuôn mã gói (vd `cll:0001`, chốt ở CLL-01). |
| Q-CLL-4 | Core First đường A ("≥ 2 app") lệch LDT §3.1 | **Core First lên 1.1 trong PR CLL-01**: đường A theo quyết định LDT §16.2.1 — *năng lực* mới vẫn cần ≥ 2 app; *bất biến / enforcement* trong vùng tin cậy được nhận khi có ADR trả lời đủ bảy câu LDT §3.1, dù mới một app phát hiện. Ghi rõ công cụ dò ứng viên và `doctor --tim` là **chưa có**. |
| Q-CLL-5 | Mảnh biên nhận bắt buộc với PR nào? | PR chọn A / B / C ở ô "Lõi hay app?" hoặc chạm thư mục lõi; PR khác không cần. <!-- [2026-12-06 08:30 PM Johnny Chu - Chu Hoàng Anh] CLL-01b --> |
| Q-CLL-6 | Repo PHP / WordPress? | **Ngoài phạm vi.** CLL chỉ áp cho repo dùng lõi open-silk: open-silk, bizcity-platform, open-ketoan, open-cake, open-kiot (đều ghim `@bizcity/*` từ bản phát hành open-silk). |
| Q-CLL-7 | Ai xử lý ca, nhịp rà? | Nhóm Lõi theo nhịp rà PR hiện có; chủ dự án duyệt CAP-2 / CAP-3. |

## 2. Việc theo gói (theo cổng thoát, không hẹn thời lượng)

| Gói | Repo chủ trì | Việc | Cổng thoát | Trạng thái |
|---|---|---|---|---|
| CLL-00 | bizcity-platform | kiểm kê HEAD, chuẩn, công cụ, chỉ số đang có; khoảng trống, trùng tên, quyết định | chủ duyệt Q-CLL-1…4 | ✔ PR này |
| CLL-01 | bizcity-platform | `BIZCITY-CAPABILITY-LEARNING-v1.md` 0.1 nháp (phân loại CAP-1…8 ↔ A / B / C, vòng đời, luật riêng tư / lịch sử theo FL-09, FL-10); Core First 1.1 (Q-CLL-4); dòng T1 ở bản đồ chuẩn; `standards.json`; CHANGELOG | `standard-check` ĐẠT; chủ duyệt văn bản | ✔ #86, #87 (chuẩn nháp, Q-CLL-5…7); chủ duyệt văn bản 2026-12-06 ⇒ 1.0.0 (CLL-01c) <!-- [2026-12-06 08:05 PM Johnny Chu - Chu Hoàng Anh] CLL-01 --> |
| CLL-02 | bizcity-platform | `schema/capability-learning/` (mảnh biên nhận, observation, case) + `vectors/` đúng / sai | vector sai bị bắt hết | ✔ 12 đúng / 40 sai, SC-CLL-1 trong `npm test` <!-- [2026-12-06 08:50 PM Johnny Chu - Chu Hoàng Anh] CLL-02 --> |
| CLL-03 | bizcity-platform | khối AGENTS `templates/loi-truoc/` + ô CLL trong mẫu PR (không mở form song song); SC-STD-4 nhận dấu cũ và mới, cảnh báo thiếu dòng CLL | repo đang có khối `@1` không rớt mức S1 | ✔ ở platform: mẫu + SC-STD-4 (giữ `@1`, thử 4 repo không đổi mức) — chép vào repo app ở CLL-06 <!-- [2026-12-06 09:10 PM Johnny Chu - Chu Hoàng Anh] CLL-03 --> |
| CLL-04 | bizcity-platform | `tools/capability-check.mjs` (`--repo`, `--strict`, `--collect`, `--report`, `--self-test`), fixtures, vào `npm test`; không gọi mạng, không phụ thuộc | tự kiểm ca âm: trùng id, thiếu nguồn, trạng thái vượt bằng chứng, SKIP coi là PASS, app tiềm năng đếm như đã xác nhận | ✔ SC-CLL-1…4 + báo cáo, chạy thật trên 5 repo (0 bản ghi); nấc 1, strict chưa bật CI <!-- [2026-12-06 09:40 PM Johnny Chu - Chu Hoàng Anh] CLL-04 --> |
| CLL-05 | open-silk | công cụ dò ứng viên (S005-BX-1, lane T), `doctor --tim` (S005-BX-2, lane R), nối tra năng lực với `core.meta.registry`; PR lõi trỏ case | theo CLAIMS / LANES của open-silk | ◐ chủ nhận lane 2026-12-06 (BX-1 lane T, BX-2 lane R) <!-- [2026-12-06 10:05 PM Johnny Chu - Chu Hoàng Anh] CLL-01c --> · **CLL-05a** open-silk #428: `tools/tim-loi.mjs` (tra lõi tĩnh: action, export + đường import, CHANGELOG; gõ tiếng Việt được) + `tools/ung-vien-loi.mjs` (đánh dấu, hàm trùng giữa app, hàm app trùng lõi, bảng trùng tên) + bảng sinh `docs/scoreboard/UNG-VIEN-LOI.md`; PR mang biên nhận CLL đầu tiên, `--strict` ĐẠT. Lượt đầu: 1 ứng viên — `ensureAppRole` ở open-cake + open-kiot (đề xuất ca thật đầu tiên cho CLL-06). Còn: `bizcity doctor --tim` + `dev link-core` chờ S005-ML-3 (`@bizcity/cli` chưa có, chưa ai nhận); mục "Đóng góp lõi" ở scoreboard <!-- [2026-12-06 09:08 PM Johnny Chu - Chu Hoàng Anh] CLL-05a --> |
| CLL-06 | open-ketoan · open-cake · open-kiot | mỗi repo ít nhất một ca thật (gap / dùng lại / pattern) có bằng chứng; chép khối mới | ca end-to-end có PR, test, phiên bản; không dùng fixture làm bằng chứng | ◐ <!-- [2026-12-06 09:31 PM Johnny Chu - Chu Hoàng Anh] CLL-06 --> **ca thật, chủ duyệt 2026-12-06:** `cll:0001` `db.runtime-role` (quan sát open-cake, open-kiot — `ensureAppRole` chép ở hai app; CAP-3 · A; open-silk ADR-0013) và `cll:0002` `dev.cli` (quan sát open-ketoan — CLI trộn lệnh chung / kế toán, trùng tên gói; CAP-3 · B → rút lên; open-silk ADR-0014, lane R nhận S005-ML-3). Cả hai ở bậc `decided`; khối "Lõi trước" + mẫu PR 1.3 đã chép vào open-silk, open-ketoan, open-cake, open-kiot. <!-- [2026-12-07 05:04 PM Johnny Chu - Chu Hoàng Anh] CLL-06 --> **`cll:0002` đã `published` (2026-12-07):** S005-ML-3 bốn đợt (open-silk #439, #442, #444, #447 — ADR-0014 §4 đủ) ⇒ `verified`; `@bizcity/cli` phát hành trong lõi `v0.8.0-beta.10` (#458, gate ĐẠT) ⇒ `published`. Còn để `reused`: open-cake hoặc open-kiot dùng `bizcity` từ lõi; open-ketoan đổi tên gói và cắm lệnh kế toán (ADR-0014 D4). <!-- [2026-12-07 05:37 PM Johnny Chu - Chu Hoàng Anh] CLL-06 --> **`cll:0002` đã `reused` (2026-12-07):** open-kiot #13 và open-cake #25 (hai app độc lập) lên lõi 0.8.0-beta.10 và dùng `@bizcity/cli` (`pnpm core:link / core:unlink` = `bizcity dev link-core`, `core:tim` = `doctor --tim`). Còn ADR-0014 D4 ở open-ketoan (sau v0.3.0). <!-- [2026-12-06 11:32 PM Johnny Chu - Chu Hoàng Anh] CLL-06 --> **`cll:0001` đã `published` (2026-12-06):** ADR-0013 làm ở open-silk #432 (test tiến trình thật §4, 6/6, local), phát hành trong lõi `v0.8.0-beta.8` (#433, `trust-scoreboard --gate` ĐẠT, CHANGELOG "Đến từ app: open-cake, open-kiot"). <!-- [2026-12-07 12:20 AM Johnny Chu - Chu Hoàng Anh] CLL-06 --> **App nguồn đã dùng (2026-12-07):** open-cake #24 và open-kiot #12 lên lõi 0.8.0-beta.8, xoá `ensureAppRole`, gọi `ensureRuntimeRole` của lõi (test Postgres thật 209/209, 61/61) — ghi ở `adoption_refs`; hai app này là app nguồn nên **không** tính `reused` (SC-CLL-3). <!-- [2026-12-07 09:35 AM Johnny Chu - Chu Hoàng Anh] CLL-06 --> **Phụ lục A (2026-12-07):** open-ketoan chưa dùng được bản beta.8 vì lõi cấp lại quyền sau mỗi lần migrate ⇒ trả `DELETE` bảng sổ / `UPDATE` cột tiền / `EXECUTE` hàm ghi giá vốn mà app đã thu (thử trên CSDL nháp). Chủ duyệt ADR-0013 phụ lục A: cấp một lần, dấu là quyền mặc định (open-silk #437, #438 — test 9/9), phát hành `v0.8.0-beta.9` (#440, gate ĐẠT, core 97.0). **Còn để xong CLL-06:** open-ketoan (app độc lập, `potential_apps`) lên beta.9 và dùng `ensureRuntimeRole` cho `ketoan_app` ⇒ `reused` — chủ chốt 2026-12-07: làm **sau khi open-ketoan phát hành v0.3.0** (không đổi lõi giữa cổng rc.1) |
| CLL-07 | bizcity-platform | ánh xạ chỉ số CLL sang danh mục đang có (bản đồ LDT); chỉ số mới chỉ sau ADR | báo cáo có tử / mẫu số, thiếu ⇒ `not_measured` | ☐ |
| CLL-08 | chủ skill / Business Registry | đóng gói pattern đã kiểm thành skill / template có phiên bản, nghiệm thu | theo chủ sở hữu tài sản | ☐ |

> **Phân vai** (giống PHASE-003): nhóm Lõi làm cơ chế (chuẩn, schema, bộ kiểm, khối chỉ dẫn, công cụ dò); repo nghiệp vụ làm ca thật và quyết định nghiệp vụ. Không sửa repo khác trong PR của repo này.

## 3. Ràng buộc

- Dùng lại, không dựng mới: Core Admission là LDT §3.1 (bảy câu) + §6.4, không viết bộ câu thứ hai; vòng đời học theo nếp FL (lịch sử chỉ thêm, `unknown` giữ nguyên, không tự nâng `verified`).
- Chỉ mục / báo cáo là bản **sinh** từ nguồn; không nhập tay số liệu.
- CI đang không chạy (Actions khoá billing): bằng chứng chạy máy ghi nhãn `LOCAL`.
- Không ghi CLL cho mọi thao tác nhỏ; không bắt bugfix thuần phải có CLL (đi FL).
- Heuristic dò mã trùng chỉ sinh ứng viên; không tự phán, không tự gộp case. Không dùng LLM làm cổng cứng.
- Không đưa dữ liệu khách, bí mật, mã riêng tư lên repo công khai (FL-10).

## 4. Việc còn chờ chủ

<!-- [2026-12-06 10:05 PM Johnny Chu - Chu Hoàng Anh] CLL-01c — chủ duyệt ba mục 2026-12-06 ("duyệt còn lại"). -->
1. ~~Duyệt văn bản chuẩn CLL-01~~ — **duyệt 2026-12-06**, chuẩn 1.0.0.
2. ~~Lane nhận CLL-05 ở open-silk~~ — **duyệt 2026-12-06**: BX-1 lane T, BX-2 lane R; vẫn giữ chỗ theo CLAIMS / LANES của open-silk trước khi code.
3. ~~Bằng chứng CLL-04~~ — **nhận `LOCAL`** cho tới khi Actions mở lại (chuẩn §10, Q-CLL-9).

<!-- [2026-12-06 09:08 PM Johnny Chu - Chu Hoàng Anh] CLL-05a --> Việc mới cần chủ: **ai nhận S005-ML-3** (gói `@bizcity/cli`, lane R) — `doctor --tim` và `dev link-core` của CLL-05 chờ gói này.

Ngoài việc trên, không còn việc chờ chủ ở phase này; việc tiếp theo: CLL-05 (open-silk), CLL-06 (ca thật ở ba repo app), CLL-07, CLL-08.
